import { DurableObject } from "cloudflare:workers";
import { Effect, Option, Schema } from "effect";
import { bundledBoot, createKernel, MemoryFs, readKwsparse } from "unkernel/web";
import type { CreateKernelOptions, ExecResult, KernelInstance } from "unkernel/web";
import kernelWasm from "unkernel/unkernel.wasm";
import { HttpStatus } from "@tom/constants/http";
import { ProblemType } from "@tom/constants/problem";
import { TomSecretsSchema } from "@tom/schemas/secrets";
import { RexError } from "@tom/types/errors";
import { readCloudflareEnv, type CloudflareEnv } from "@tom/utils/config";
import { logLevelFromEnv, otelConfigFromResolvedEnv } from "@tom/utils/logging";
import {
  attachRequestContext,
  logContextFromRequest,
  runEffect,
  sendErrorAlert,
  toErrorMessage,
  toProblemResponse,
} from "@tom/utils/worker";
import { authenticateBearer } from "../../utils/auth.ts";
import { ACME_API_HOST, ACME_PROXY_HOST, ACME_PROXY_PORT } from "./acme-proxy.ts";
import { ChunkedFileFs, ChunkWriter } from "./blob-fs.ts";
import { workersNetBackend } from "./net.ts";
import { parseTailscaleAddress } from "./rex-status.ts";
import { MemoryBlockDevice, SqlBlockDevice, type ChunkStore } from "./sql-disk.ts";

// Not exported: workerd treats every entrypoint-module export as a handler.
// Keep the URL in step with the pinned unkernel release tag.
const DEFAULT_DISTRO_URL =
  "https://github.com/pithings/unkernel/releases/download/v0.3.0-261211-8c60aa6/alpine.erofs";

const DISK_SIZE_KEY = "rexDiskSize";
const REX_CHUNKS = "rex_chunks";
const REX_ARCHIVE_CHUNKS = "rex_archive_chunks";
const REX_ARCHIVE_META = "rex_archive_meta";
const DISTRO_CHUNKS = "distro_chunks";
const DISTRO_META = "distro_meta";
const DISTRO_CHUNK_SIZE = 1 << 20;
const ALARM_INTERVAL_MS = 60_000;
const DISTRO_FETCH_TIMEOUT_MS = 60_000;
const OUTPUT_TAIL_CHARS = 16_384;
const MAX_OUTPUT_CHARS = 32_768;
const MAX_EXEC_BUFFER_BYTES = 1 << 20;
const DEFAULT_EXEC_DEADLINE_MS = 120_000;
const MAX_EXEC_DEADLINE_MS = 300_000;
const DEFAULT_MEMORY_MIB = 64;
const TAILSCALE_KEY_MOUNT = "/mnt/host";
const TAILSCALE_KEY_FILE = "tailscale-auth-key";
const REX_SCRIPT_MOUNT = "/mnt/rex-script";
const REX_ARCHIVE_MOUNT = "/mnt/rex-archive";
const REX_ARCHIVE_FILENAME = "rex-linux-arm64-musl.tar.gz";
const REX_RELEASE_URL = "https://blob.superlogical.com/api/releases/rex/stable";
const REX_INSTALL_SCRIPT_URL = "https://pkgs.superlogical.com/rex/install.sh";
const REX_ARCHIVE_TIMEOUT_MS = 120_000;
const REX_SCRIPT_TIMEOUT_MS = 30_000;
const ACME_PROXY_DIR = "/data/rex-acme";
const ACME_PROXY_ROOTS = `${ACME_PROXY_DIR}/roots.pem`;
const ACME_PROXY_SETUP_DEADLINE_MS = 180_000;
const REX_STATUS_DEADLINE_MS = 10_000;
const REX_STATUS_POLL_INTERVAL_MS = 5_000;
const REX_STATUS_POLL_MAX_MS = 300_000;
const ACME_PROXY_SETUP = `set -eu
dir=${ACME_PROXY_DIR}
mkdir -p "$dir"
if ! command -v openssl >/dev/null 2>&1 || ! command -v socat >/dev/null 2>&1; then
  apk add --no-cache openssl socat >/dev/null
fi
ca_valid=0
if [ -s "$dir/ca.crt" ] && [ -s "$dir/ca.key" ] && [ -s "$dir/roots.pem" ] && openssl x509 -checkend 604800 -noout -in "$dir/ca.crt" >/dev/null 2>&1; then
  ca_valid=1
fi
if [ "$ca_valid" -eq 0 ]; then
  rm -f "$dir/ca.key" "$dir/ca.crt" "$dir/roots.pem" "$dir/server.key" "$dir/server.crt"
  openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -keyout "$dir/ca.key" -out "$dir/ca.crt" -days 3650 -subj "/CN=Rex ACME proxy CA" -addext "basicConstraints=critical,CA:TRUE" -addext "keyUsage=critical,keyCertSign,cRLSign" >/dev/null 2>&1
  cat /etc/ssl/certs/ca-certificates.crt "$dir/ca.crt" > "$dir/roots.pem"
  chmod 600 "$dir/ca.key"
fi
if [ ! -s "$dir/server.crt" ] || [ ! -s "$dir/server.key" ] || ! openssl x509 -checkend 604800 -noout -in "$dir/server.crt" >/dev/null 2>&1; then
  openssl req -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -keyout "$dir/server.key" -out "$dir/server.csr" -subj "/CN=${ACME_API_HOST}" -addext "subjectAltName=DNS:${ACME_API_HOST}" >/dev/null 2>&1
  openssl x509 -req -in "$dir/server.csr" -CA "$dir/ca.crt" -CAkey "$dir/ca.key" -CAcreateserial -out "$dir/server.crt" -days 365 -copy_extensions copy >/dev/null 2>&1
  rm -f "$dir/server.csr" "$dir/ca.srl"
  chmod 600 "$dir/server.key"
fi
if ! grep -q '${ACME_API_HOST}' /etc/hosts; then
  echo '127.0.0.1 ${ACME_API_HOST}' >> /etc/hosts
fi
pkill -x socat >/dev/null 2>&1 || true
attempt=0
while pgrep -x socat >/dev/null 2>&1 && [ "$attempt" -lt 25 ]; do
  sleep 0.2
  attempt=$((attempt + 1))
done
if pgrep -x socat >/dev/null 2>&1; then
  pkill -9 -x socat >/dev/null 2>&1 || true
  sleep 0.2
fi
nohup socat OPENSSL-LISTEN:443,bind=127.0.0.1,reuseaddr,fork,cert="$dir/server.crt",key="$dir/server.key",verify=0 TCP:${ACME_PROXY_HOST}:${ACME_PROXY_PORT} </dev/null >"$dir/socat.log" 2>&1 &
socat_pid=$!
sleep 1
kill -0 "$socat_pid"`;
const ROUTES = new Map<string, string>([
  ["/rex/boot", "POST"],
  ["/rex/status", "GET"],
  ["/rex/exec", "POST"],
  ["/rex/stop", "POST"],
]);

// unkernel's web platform reads location.href; Workers has no location global.
if (!("location" in globalThis)) {
  Reflect.set(globalThis, "location", new URL("https://rex.internal/"));
}

type RexEnv = CloudflareEnv & {
  readonly REX_KERNEL: DurableObjectNamespace<RexKernel>;
  // Plain vars set by the stack (see rex.run.ts).
  readonly UNKERNEL_DISTRO_URL?: string | undefined;
  readonly REX_MEMORY_MIB?: string | undefined;
  // Plain var only under `alchemy dev`; deployed rex reads TOM_SECRETS below.
  readonly TAILSCALE_AUTH_KEY?: string | undefined;
};

const RexSecrets = Schema.Struct({
  CONTROL_TOKEN: Schema.String.check(Schema.isMinLength(32)),
});

type RexSecrets = Schema.Schema.Type<typeof RexSecrets>;

const ExecRequest = Schema.Struct({
  command: Schema.String.check(Schema.isMinLength(1)),
  timeoutMs: Schema.optional(
    Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: MAX_EXEC_DEADLINE_MS })),
  ),
});

const parseRexSecrets = (env: CloudflareEnv): Effect.Effect<RexSecrets, RexError> =>
  Schema.decodeUnknownEffect(RexSecrets)(env).pipe(
    Effect.mapError((cause) => new RexError({ message: "Rex secrets are invalid", cause })),
  );

const rexError = (message: string, cause: unknown): RexError =>
  cause instanceof RexError
    ? cause
    : new RexError({ message: `${message}: ${toErrorMessage(cause)}`, cause });

const RexRelease = Schema.Struct({
  artifacts: Schema.Array(
    Schema.Struct({
      filename: Schema.String,
      size: Schema.Finite,
      downloadUrl: Schema.String,
    }),
  ),
});

interface RexArchivePlan {
  readonly url: string;
  readonly size: number;
}

const readRexArchivePlan = (): Effect.Effect<RexArchivePlan, RexError> =>
  Effect.tryPromise({
    try: () => fetch(REX_RELEASE_URL, { signal: AbortSignal.timeout(REX_SCRIPT_TIMEOUT_MS) }),
    catch: (cause) => rexError("Rex release lookup failed", cause),
  }).pipe(
    Effect.flatMap((response) =>
      response.ok
        ? Effect.tryPromise({
            try: () => response.json(),
            catch: (cause) => rexError("Rex release lookup failed", cause),
          })
        : Effect.fail(
            new RexError({ message: `Rex release lookup failed: HTTP ${response.status}` }),
          ),
    ),
    Effect.flatMap(Schema.decodeUnknownEffect(RexRelease)),
    Effect.flatMap((release) => {
      const artifact = release.artifacts.find(
        (candidate) => candidate.filename === REX_ARCHIVE_FILENAME,
      );
      return artifact === undefined
        ? Effect.fail(new RexError({ message: `Rex release has no ${REX_ARCHIVE_FILENAME}` }))
        : Effect.succeed({ url: artifact.downloadUrl, size: artifact.size });
    }),
    Effect.mapError((cause) => rexError("Rex release lookup failed", cause)),
  );

const readRexInstallScript = (): Effect.Effect<string, RexError> =>
  Effect.tryPromise({
    try: async () => {
      const response = await fetch(REX_INSTALL_SCRIPT_URL, {
        signal: AbortSignal.timeout(REX_SCRIPT_TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} from ${REX_INSTALL_SCRIPT_URL}`);
      }
      return response.text();
    },
    catch: (cause) => rexError("Rex install script fetch failed", cause),
  });

/**
 * The one-time Tailscale auth key is read directly from TOM_SECRETS so
 * readCloudflareEnv never materializes it into other workers.
 */
const readTailscaleAuthKey = (env: RexEnv): Effect.Effect<string | undefined, RexError> => {
  if (env.TAILSCALE_AUTH_KEY) return Effect.succeed(env.TAILSCALE_AUTH_KEY);
  const binding = env.TOM_SECRETS;
  if (binding === undefined) return Effect.undefined;
  return Effect.tryPromise({
    try: () => binding.get(),
    catch: (cause) => new RexError({ message: "TOM_SECRETS read failed", cause }),
  }).pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(TomSecretsSchema)),
    Effect.map((bundle) => bundle.TAILSCALE_AUTH_KEY || undefined),
    Effect.mapError((cause) => rexError("TAILSCALE_AUTH_KEY unavailable", cause)),
  );
};

const truncateOutput = (text: string): string =>
  text.length > MAX_OUTPUT_CHARS ? `${text.slice(0, MAX_OUTPUT_CHARS)}\n…truncated` : text;

const exitFailure = (label: string, result: ExecResult): RexError =>
  new RexError({
    message: `${label} failed (exit ${result.exitCode}): ${result.stderr.slice(-512)}`,
  });

/** A SQLite chunk table behind the ChunkStore interface (the data disk). */
const sqlChunkStore = (sql: SqlStorage): ChunkStore => ({
  get: (chunk) => {
    const row = sql
      .exec<{ readonly data: ArrayBuffer }>(`SELECT data FROM ${REX_CHUNKS} WHERE chunk = ?`, chunk)
      .toArray()[0];
    return row === undefined ? undefined : new Uint8Array(row.data);
  },
  put: (chunk, data) => {
    sql.exec(
      `INSERT INTO ${REX_CHUNKS} (chunk, data) VALUES (?, ?) ON CONFLICT(chunk) DO UPDATE SET data = excluded.data`,
      chunk,
      new Uint8Array(data).buffer as ArrayBuffer,
    );
  },
  delete: (chunk) => {
    sql.exec(`DELETE FROM ${REX_CHUNKS} WHERE chunk = ?`, chunk);
  },
});

const readDistroImage = (sql: SqlStorage, size: number): Uint8Array => {
  const bytes = new Uint8Array(size);
  // oxlint-disable-next-line anti-slop/no-let -- the cursor advances by each stored blob's length
  let offset = 0;
  const rows = sql
    .exec<{ readonly data: ArrayBuffer }>(`SELECT data FROM ${DISTRO_CHUNKS} ORDER BY chunk`)
    .toArray();
  for (const row of rows) {
    const chunk = new Uint8Array(row.data);
    if (offset + chunk.byteLength > size) break;
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  if (offset !== size) {
    throw new RexError({ message: "Cached distro image is corrupt" });
  }
  return bytes;
};

interface RexState {
  readonly booted: boolean;
  readonly booting: boolean;
  readonly exit: { readonly code: number; readonly reason: string } | null;
  readonly memoryMiB: number | null;
  readonly rexInstalled: boolean | null;
  readonly rexServerStatus: string | null;
  readonly tailscaleAddress: string | null;
  readonly tailscaleAuthKeyPresent: boolean;
  readonly outputTail: string;
}

/**
 * One unkernel Linux machine (Alpine + Rex) in one Durable Object. Its
 * 4 KiB SQL chunks are the guest's persistent data disk, seeded once from
 * the kernel bundle's kwdata template; an eviction reboots the guest and
 * re-runs the idempotent install/start.
 */
export class RexKernel extends DurableObject<RexEnv> {
  private vm: KernelInstance | undefined;
  private booting: Promise<KernelInstance> | undefined;
  private abandonedVm: KernelInstance | undefined;
  private stopping: Promise<void> | undefined;
  private ensuring: Promise<void> | undefined;
  private ensuredVm: KernelInstance | undefined;
  private outputTail = "";
  private lastExit: { code: number; reason: string } | null = null;
  private rexInstalled: boolean | undefined;
  private rexServerStatus: string | undefined;
  private tailscaleAddress: string | undefined;
  private statusWatcher: Promise<void> | undefined;
  private execQueue: Promise<void> = Promise.resolve();
  private generation = 0;

  override async fetch(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
    switch (pathname) {
      case "/rex/boot":
        return this.bootResponse();
      case "/rex/status":
        return Response.json(await this.state());
      case "/rex/exec":
        return this.execResponse(request);
      case "/rex/stop":
        return this.stopResponse();
      default:
        return toProblemResponse(HttpStatus.NotFound, "Not found", { type: ProblemType.NotFound });
    }
  }

  /**
   * The keepalive alarm: when the machine is up with Rex ensured there is
   * nothing to do; after an eviction it is what brings the guest (and its
   * Tailscale device) back without a control request.
   */
  override async alarm(): Promise<void> {
    const generation = this.generation;
    try {
      if (this.ensuredVm === undefined) {
        await this.ensureRex();
      } else if (
        this.tailscaleAddress === undefined &&
        this.vm !== undefined &&
        this.statusWatcher === undefined
      ) {
        const statusText = await this.tryReadRexServerStatus(this.vm, generation);
        if (statusText !== undefined) this.recordRexServerStatus(statusText);
      }
    } catch (cause) {
      console.error("rex ensure failed", toErrorMessage(cause));
    }
    if (this.generation === generation) {
      await this.scheduleAlarm();
    }
  }

  private async bootResponse(): Promise<Response> {
    try {
      await this.ensureRex();
      return Response.json(await this.state());
    } catch (cause) {
      console.error("rex ensure failed", toErrorMessage(cause));
      if (cause instanceof RexError) {
        return toProblemResponse(HttpStatus.BadGateway, "Failed to boot rex machine", {
          type: ProblemType.Upstream,
          detail: cause.message,
        });
      }
      return toProblemResponse(HttpStatus.InternalServerError, "Internal server error");
    }
  }

  private async execResponse(request: Request): Promise<Response> {
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = Option.getOrUndefined(Schema.decodeUnknownOption(ExecRequest)(body));
    if (parsed === undefined) {
      return toProblemResponse(HttpStatus.BadRequest, "Expected { command: string }");
    }
    try {
      const vm = await this.ensureVm();
      const result = await this.execute(vm, "sh", ["-c", parsed.command], {
        deadlineMs: parsed.timeoutMs ?? DEFAULT_EXEC_DEADLINE_MS,
      });
      return Response.json({
        stdout: truncateOutput(result.stdout),
        stderr: truncateOutput(result.stderr),
        exitCode: result.exitCode,
        signal: result.signal,
      });
    } catch (cause) {
      console.error("rex exec failed", toErrorMessage(cause));
      return toProblemResponse(HttpStatus.BadGateway, "Guest exec failed", {
        type: ProblemType.Upstream,
        detail: toErrorMessage(cause),
      });
    }
  }

  private async stopResponse(): Promise<Response> {
    const stop = this.stopping ?? this.stopVm();
    this.stopping = stop;
    try {
      await stop;
      return Response.json({ stopped: true });
    } catch (cause) {
      console.error("rex stop failed", toErrorMessage(cause));
      return toProblemResponse(HttpStatus.BadGateway, "Failed to stop rex machine", {
        type: ProblemType.Upstream,
        detail: toErrorMessage(cause),
      });
    } finally {
      if (this.stopping === stop) this.stopping = undefined;
    }
  }

  private async stopVm(): Promise<void> {
    this.generation += 1;
    this.ensuring = undefined;
    const booting = this.booting;
    this.booting = undefined;
    const vm = this.vm;
    const booted = booting === undefined ? undefined : await booting.catch(() => undefined);
    const target = vm ?? booted ?? this.abandonedVm;
    this.abandonedVm = undefined;
    if (target === undefined) {
      this.resetVmState();
    } else {
      try {
        const exit = await this.shutdownVm(target);
        this.resetVmState();
        this.lastExit = { code: exit.code, reason: exit.reason };
      } catch (cause) {
        this.vm = target;
        throw cause;
      }
    }
    await this.ctx.storage.deleteAlarm();
  }

  private async shutdownVm(vm: KernelInstance): Promise<{ code: number; reason: string }> {
    try {
      await vm.sync();
    } catch (cause) {
      console.error("rex sync failed", toErrorMessage(cause));
    }
    return vm.stop();
  }

  private resetVmState(): void {
    this.vm = undefined;
    this.ensuredVm = undefined;
    this.rexInstalled = undefined;
    this.rexServerStatus = undefined;
    this.tailscaleAddress = undefined;
    this.statusWatcher = undefined;
    this.execQueue = Promise.resolve();
  }

  private async state(): Promise<RexState> {
    const authKey = await Effect.runPromise(readTailscaleAuthKey(this.env));
    return {
      booted: this.vm !== undefined,
      booting: this.booting !== undefined,
      exit: this.lastExit,
      memoryMiB: this.vm?.memoryMiB ?? null,
      rexInstalled: this.rexInstalled ?? null,
      rexServerStatus: this.rexServerStatus ?? null,
      tailscaleAddress: this.tailscaleAddress ?? null,
      tailscaleAuthKeyPresent: authKey !== undefined,
      outputTail: this.outputTail,
    };
  }

  private async ensureVm(): Promise<KernelInstance> {
    while (this.stopping !== undefined) {
      await this.stopping.catch(() => undefined);
    }
    if (this.vm !== undefined) return this.vm;
    if (this.booting !== undefined) return this.booting;
    const generation = this.generation;
    const booting = this.bootKernel()
      .catch((cause: unknown) => {
        if (this.generation === generation) {
          void this.scheduleAlarm().catch((cause: unknown) => {
            console.error("rex alarm schedule failed", toErrorMessage(cause));
          });
        }
        throw cause;
      })
      .then((vm) => {
        if (this.generation !== generation) {
          this.abandonedVm = vm;
          throw new RexError({ message: "rex machine stopped while booting" });
        }
        this.vm = vm;
        this.lastExit = null;
        void this.scheduleAlarm().catch((cause: unknown) => {
          console.error("rex alarm schedule failed", toErrorMessage(cause));
        });
        return vm;
      });
    this.booting = booting;
    const clear = () => {
      if (this.booting === booting) this.booting = undefined;
    };
    void booting.then(clear, clear);
    return booting;
  }

  private async bootKernel(): Promise<KernelInstance> {
    try {
      const authKey = await Effect.runPromise(readTailscaleAuthKey(this.env));
      this.createTables();
      const disk = await this.dataDisk();
      const distro = await this.distroDevice();
      const requestedMiB = Number.parseInt(this.env.REX_MEMORY_MIB ?? "", 10);
      const options: CreateKernelOptions = {
        kernel: kernelWasm,
        distro,
        disks: [disk],
        net: workersNetBackend(),
        memoryMiB: Number.isFinite(requestedMiB) ? requestedMiB : DEFAULT_MEMORY_MIB,
        // The interpreter alone fits the isolate budget; the JIT compiles
        // hot guest blocks to wasm modules at runtime and is not needed here.
        jit: false,
        cpus: 1,
      };
      if (authKey) {
        options.mounts = {
          [TAILSCALE_KEY_MOUNT]: new MemoryFs({ [TAILSCALE_KEY_FILE]: authKey }),
        };
      }
      const vm = await createKernel(options);
      const decoder = new TextDecoder();
      vm.onOutput((bytes) => {
        this.outputTail = (this.outputTail + decoder.decode(bytes, { stream: true })).slice(
          -OUTPUT_TAIL_CHARS,
        );
      });
      void vm.exited.then((exit) => {
        if (this.vm !== vm || this.stopping !== undefined) return;
        this.lastExit = { code: exit.code, reason: exit.reason };
        this.resetVmState();
      });
      console.info("rex kernel booted", { memoryMiB: vm.memoryMiB, cmdline: vm.cmdline });
      return vm;
    } catch (cause) {
      throw rexError("unkernel boot failed", cause);
    }
  }

  private execute(
    vm: KernelInstance,
    file: string,
    args: ReadonlyArray<string>,
    opts: { readonly user?: string; readonly deadlineMs: number },
  ): Promise<ExecResult> {
    const run = async (): Promise<ExecResult> => {
      try {
        return await vm.exec(file, args, {
          // unkernel's timeout only bounds the terminal handshake; the
          // deadline signal is what bounds a hung guest program.
          signal: AbortSignal.timeout(opts.deadlineMs),
          maxBuffer: MAX_EXEC_BUFFER_BYTES,
          ...(opts.user !== undefined && { user: opts.user }),
        });
      } catch (cause) {
        throw rexError(`guest exec ${file} failed`, cause);
      }
    };
    const next = this.execQueue.then(run, run);
    this.execQueue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  private ensureRex(): Promise<void> {
    if (this.vm !== undefined && this.ensuredVm === this.vm) return Promise.resolve();
    if (this.ensuring !== undefined) return this.ensuring;
    const ensuring = this.runEnsure();
    this.ensuring = ensuring;
    const clear = () => {
      if (this.ensuring === ensuring) this.ensuring = undefined;
    };
    void ensuring.then(clear, clear);
    return ensuring;
  }

  /** Boot, install Rex if needed, start its tailnet server, and record status. */
  private async runEnsure(): Promise<void> {
    const generation = this.generation;
    const vm = await this.ensureVm();
    this.assertCurrent(generation);
    const authKey = await Effect.runPromise(readTailscaleAuthKey(this.env));
    this.assertCurrent(generation);

    const installed = await this.execute(vm, "sh", ["-c", "command -v rex >/dev/null 2>&1"], {
      user: "root",
      deadlineMs: 30_000,
    });
    if (installed.exitCode !== 0) {
      await this.installRex(vm, generation);
    }
    this.assertCurrent(generation);
    const version = await this.execute(vm, "rex", ["version"], { deadlineMs: 30_000 });
    if (version.exitCode !== 0) throw exitFailure("rex version", version);
    this.assertCurrent(generation);
    this.rexInstalled = true;

    const proxy = await this.execute(vm, "sh", ["-c", ACME_PROXY_SETUP], {
      user: "root",
      deadlineMs: ACME_PROXY_SETUP_DEADLINE_MS,
    });
    if (proxy.exitCode !== 0) throw exitFailure("acme proxy setup", proxy);
    this.assertCurrent(generation);

    const keyArg = authKey
      ? ` --tailscale-auth-key-file ${TAILSCALE_KEY_MOUNT}/${TAILSCALE_KEY_FILE}`
      : "";
    const start = await this.execute(
      vm,
      "sh",
      [
        "-c",
        `rex server start --tailscale --tailscale-hostname rex${keyArg} --env SSL_CERT_FILE=${ACME_PROXY_ROOTS}`,
      ],
      { deadlineMs: 120_000 },
    );
    if (start.exitCode !== 0) throw exitFailure("rex server start", start);
    this.assertCurrent(generation);

    const statusText = await this.readRexServerStatus(vm);
    this.assertCurrent(generation);
    if (this.vm !== vm) {
      throw new RexError({ message: "rex machine stopped while ensuring server" });
    }
    this.recordRexServerStatus(statusText);
    this.ensuredVm = vm;
    if (this.tailscaleAddress === undefined) this.startStatusWatcher(vm, generation);
    console.info("rex server ensured", { tailscaleAddress: this.tailscaleAddress ?? "none" });
  }

  private async readRexServerStatus(vm: KernelInstance): Promise<string> {
    const status = await this.execute(vm, "rex", ["server", "status"], {
      deadlineMs: REX_STATUS_DEADLINE_MS,
    });
    if (status.exitCode !== 0) throw exitFailure("rex server status", status);
    return `${status.stdout}${status.stderr}`.trim();
  }

  private async tryReadRexServerStatus(
    vm: KernelInstance,
    generation: number,
  ): Promise<string | undefined> {
    try {
      const statusText = await this.readRexServerStatus(vm);
      return this.vm === vm && this.generation === generation ? statusText : undefined;
    } catch (cause) {
      if (this.vm === vm && this.generation === generation) {
        console.error("rex server status failed", toErrorMessage(cause));
      }
      return undefined;
    }
  }

  private recordRexServerStatus(statusText: string): void {
    this.rexServerStatus = statusText;
    const address = parseTailscaleAddress(statusText);
    if (address !== undefined) this.tailscaleAddress = address;
  }

  private startStatusWatcher(vm: KernelInstance, generation: number): void {
    if (this.statusWatcher !== undefined) return;
    const watcher = this.pollRexServerStatus(vm, generation).finally(() => {
      if (this.statusWatcher === watcher) this.statusWatcher = undefined;
    });
    this.statusWatcher = watcher;
    this.ctx.waitUntil(watcher);
  }

  private async pollRexServerStatus(vm: KernelInstance, generation: number): Promise<void> {
    const deadline = Date.now() + REX_STATUS_POLL_MAX_MS;
    while (this.vm === vm && this.generation === generation) {
      await new Promise((resolve) => setTimeout(resolve, REX_STATUS_POLL_INTERVAL_MS));
      if (this.vm !== vm || this.generation !== generation) return;
      const statusText = await this.tryReadRexServerStatus(vm, generation);
      if (statusText !== undefined) {
        this.recordRexServerStatus(statusText);
        if (this.tailscaleAddress !== undefined) return;
      }
      if (Date.now() >= deadline) return;
    }
  }

  /**
   * The Worker fetch follows the release redirect that the guest cannot:
   * Workers raw TCP sockets cannot connect to Cloudflare IPs. Stream the
   * archive into SQLite and mount it read-only so the guest never needs it.
   */
  private async installRex(vm: KernelInstance, generation: number): Promise<void> {
    const plan = await Effect.runPromise(readRexArchivePlan());
    this.assertCurrent(generation);
    const script = await Effect.runPromise(readRexInstallScript());
    this.assertCurrent(generation);
    const size = await this.cacheRexArchive(plan);
    this.assertCurrent(generation);

    const scriptMount = await vm.mount(REX_SCRIPT_MOUNT, new MemoryFs({ "install.sh": script }), {
      readOnly: true,
    });
    try {
      const archiveMount = await vm.mount(
        REX_ARCHIVE_MOUNT,
        new ChunkedFileFs(REX_ARCHIVE_FILENAME, size, (chunk) => {
          const row = this.ctx.storage.sql
            .exec<{ readonly data: ArrayBuffer }>(
              `SELECT data FROM ${REX_ARCHIVE_CHUNKS} WHERE chunk = ?`,
              chunk,
            )
            .toArray()[0];
          return row === undefined ? undefined : new Uint8Array(row.data);
        }),
        { readOnly: true },
      );
      try {
        const install = await this.execute(
          vm,
          "sh",
          [
            "-c",
            `mkdir -p /data/tmp && TMPDIR=/data/tmp sh ${REX_SCRIPT_MOUNT}/install.sh --tarball-file ${REX_ARCHIVE_MOUNT}/${REX_ARCHIVE_FILENAME}`,
          ],
          { user: "root", deadlineMs: 240_000 },
        );
        if (install.exitCode !== 0) throw exitFailure("rex install", install);
        this.dropRexArchive();
      } finally {
        await archiveMount.unmount().catch((cause: unknown) => {
          console.error("rex archive unmount failed", toErrorMessage(cause));
        });
      }
    } finally {
      await scriptMount.unmount().catch((cause: unknown) => {
        console.error("rex script unmount failed", toErrorMessage(cause));
      });
    }
  }

  private async cacheRexArchive(plan: RexArchivePlan): Promise<number> {
    const sql = this.ctx.storage.sql;
    const cached = sql
      .exec<{ readonly url: string; readonly size: number }>(
        `SELECT url, size FROM ${REX_ARCHIVE_META} WHERE id = 1`,
      )
      .toArray()[0];
    if (cached?.url === plan.url && cached.size === plan.size) return cached.size;

    try {
      const response = await fetch(plan.url, {
        signal: AbortSignal.timeout(REX_ARCHIVE_TIMEOUT_MS),
      });
      if (!response.ok || response.body === null) {
        throw new Error(`HTTP ${response.status} from ${plan.url}`);
      }
      sql.exec(`DELETE FROM ${REX_ARCHIVE_CHUNKS}`);
      sql.exec(`DELETE FROM ${REX_ARCHIVE_META}`);
      const writer = new ChunkWriter((chunk, data) => {
        sql.exec(
          `INSERT OR REPLACE INTO ${REX_ARCHIVE_CHUNKS} (chunk, data) VALUES (?, ?)`,
          chunk,
          new Uint8Array(data).buffer as ArrayBuffer,
        );
      });
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        writer.push(value);
      }
      const size = writer.finish();
      if (size !== plan.size) {
        throw new Error(`archive size ${size} did not match expected ${plan.size}`);
      }
      sql.exec(
        `INSERT INTO ${REX_ARCHIVE_META} (id, url, size) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET url = excluded.url, size = excluded.size`,
        plan.url,
        size,
      );
      return size;
    } catch (cause) {
      sql.exec(`DELETE FROM ${REX_ARCHIVE_CHUNKS}`);
      sql.exec(`DELETE FROM ${REX_ARCHIVE_META}`);
      throw rexError("rex archive download failed", cause);
    }
  }

  private dropRexArchive(): void {
    this.ctx.storage.transactionSync(() => {
      this.ctx.storage.sql.exec(`DELETE FROM ${REX_ARCHIVE_CHUNKS}`);
      this.ctx.storage.sql.exec(`DELETE FROM ${REX_ARCHIVE_META}`);
    });
  }

  private assertCurrent(generation: number): void {
    if (this.generation !== generation) {
      throw new RexError({ message: "rex machine was stopped" });
    }
  }

  private scheduleAlarm(): Promise<void> {
    return this.ctx.storage.setAlarm(Date.now() + ALARM_INTERVAL_MS);
  }

  private createTables(): void {
    const sql = this.ctx.storage.sql;
    for (const table of [REX_CHUNKS, REX_ARCHIVE_CHUNKS, DISTRO_CHUNKS]) {
      sql.exec(
        `CREATE TABLE IF NOT EXISTS ${table} (chunk INTEGER PRIMARY KEY, data BLOB NOT NULL)`,
      );
    }
    for (const table of [REX_ARCHIVE_META, DISTRO_META]) {
      sql.exec(
        `CREATE TABLE IF NOT EXISTS ${table} (id INTEGER PRIMARY KEY CHECK (id = 1), url TEXT NOT NULL, size INTEGER NOT NULL)`,
      );
    }
  }

  /**
   * The Alpine image cached in SQL as a few blobs, keyed by URL. It is
   * fetched whole because ranged reads through the release redirect fail
   * EIO in workerd.
   */
  private async distroDevice(): Promise<MemoryBlockDevice> {
    const sql = this.ctx.storage.sql;
    const url = this.env.UNKERNEL_DISTRO_URL ?? DEFAULT_DISTRO_URL;
    const cached = sql
      .exec<{ readonly url: string; readonly size: number }>(
        `SELECT url, size FROM ${DISTRO_META} WHERE id = 1`,
      )
      .toArray()[0];
    if (cached?.url === url) {
      return new MemoryBlockDevice(readDistroImage(sql, cached.size));
    }

    const response = await fetch(url, { signal: AbortSignal.timeout(DISTRO_FETCH_TIMEOUT_MS) });
    if (!response.ok) {
      throw new RexError({ message: `distro fetch failed: HTTP ${response.status} from ${url}` });
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    const chunkCount = Math.ceil(bytes.length / DISTRO_CHUNK_SIZE);
    this.ctx.storage.transactionSync(() => {
      sql.exec(`DELETE FROM ${DISTRO_CHUNKS}`);
      Array.from({ length: chunkCount }, (_, chunk) => {
        const start = chunk * DISTRO_CHUNK_SIZE;
        sql.exec(
          `INSERT INTO ${DISTRO_CHUNKS} (chunk, data) VALUES (?, ?)`,
          chunk,
          bytes.slice(start, start + DISTRO_CHUNK_SIZE).buffer as ArrayBuffer,
        );
      });
      sql.exec(
        `INSERT INTO ${DISTRO_META} (id, url, size) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET url = excluded.url, size = excluded.size`,
        url,
        bytes.length,
      );
    });
    return new MemoryBlockDevice(bytes);
  }

  private async dataDisk(): Promise<SqlBlockDevice> {
    const store = sqlChunkStore(this.ctx.storage.sql);
    const storedSize = await this.ctx.storage.get<number>(DISK_SIZE_KEY);
    if (storedSize !== undefined) return new SqlBlockDevice(store, storedSize);

    const template = bundledBoot(kernelWasm).datadisk;
    if (template === undefined) {
      throw new RexError({ message: "unkernel bundle carries no datadisk template" });
    }
    const image = await readKwsparse(template);
    const device = new SqlBlockDevice(store, image.size);
    this.ctx.storage.transactionSync(() => {
      image.indices.forEach((block, index) => {
        device.write(block * image.blockSize, [image.block(index)]);
      });
    });
    await this.ctx.storage.put(DISK_SIZE_KEY, image.size);
    return device;
  }
}

const callKernel = (env: RexEnv, request: Request): Effect.Effect<Response, RexError> =>
  Effect.tryPromise({
    try: () => env.REX_KERNEL.getByName("rex").fetch(request),
    catch: (cause) => new RexError({ message: "Durable Object call failed", cause }),
  });

const handleRequest = (request: Request, env: RexEnv): Effect.Effect<Response, RexError> =>
  Effect.gen(function* () {
    const url = new URL(request.url);
    const method = ROUTES.get(url.pathname);
    if (method === undefined) {
      return toProblemResponse(HttpStatus.NotFound, "Not found", { type: ProblemType.NotFound });
    }
    if (request.method !== method) {
      return toProblemResponse(HttpStatus.MethodNotAllowed, "Method not allowed");
    }

    const secrets = yield* parseRexSecrets(env);
    const authorized = yield* authenticateBearer(
      request,
      secrets.CONTROL_TOKEN,
      (cause) => new RexError({ message: "Timing-safe compare failed", cause }),
    );
    if (!authorized) {
      return toProblemResponse(HttpStatus.Unauthorized, "Unauthorized", {
        type: ProblemType.Unauthorized,
      });
    }
    return yield* callKernel(env, request);
  });

const handleRequestWithAlerts = (request: Request, env: RexEnv): Effect.Effect<Response, never> =>
  handleRequest(request, env).pipe(
    Effect.catch((cause) =>
      Effect.gen(function* () {
        yield* Effect.logError("unhandled rex error", { error: toErrorMessage(cause) });
        yield* Effect.sync(() => {
          sendErrorAlert(env, "Unhandled rex error", cause);
        });
        return toProblemResponse(HttpStatus.InternalServerError, "Internal server error");
      }),
    ),
  );

const worker = {
  fetch: async (request: Request, rawEnv: RexEnv): Promise<Response> => {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({ ok: true });
    }

    const resolvedEnv = await readCloudflareEnv(rawEnv);
    const env: RexEnv = {
      ...resolvedEnv,
      REX_KERNEL: rawEnv.REX_KERNEL,
      UNKERNEL_DISTRO_URL: rawEnv.UNKERNEL_DISTRO_URL,
      REX_MEMORY_MIB: rawEnv.REX_MEMORY_MIB,
    };
    const requestId = crypto.randomUUID();
    const otel = otelConfigFromResolvedEnv(resolvedEnv);
    attachRequestContext(request, {
      requestId,
      logLevel: logLevelFromEnv(env),
      ...(otel && { otel }),
    });

    return runEffect(
      handleRequestWithAlerts(request, env),
      logContextFromRequest(request, "wwwtom-rex"),
    );
  },
};

export default worker;
