import { connect } from "cloudflare:sockets";
import { Option, Schema } from "effect";
import type { NetBackend, NetConnection, NetConnectionEvents } from "unkernel/web";
import {
  ACME_API_ORIGIN,
  ACME_PROXY_HOST,
  ACME_PROXY_PORT,
  AcmeProxyConnection,
} from "./acme-proxy.ts";

const DnsAnswer = Schema.Struct({
  type: Schema.Finite,
  data: Schema.String,
});

const DnsResponse = Schema.Struct({
  Status: Schema.Finite,
  Answer: Schema.optional(Schema.Array(DnsAnswer)),
});

const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/;

const toError = (cause: unknown): Error =>
  cause instanceof Error ? cause : new Error(String(cause));

const notFound = (name: string): Error =>
  Object.assign(new Error(`DNS name not found: ${name}`), { code: "ENOTFOUND" });

/**
 * NetStack's DNS contract: reject with `{ code: "ENOTFOUND" }` for NXDOMAIN
 * and anything else becomes SERVFAIL in the guest.
 */
const lookupIpv4 = async (name: string): Promise<string[]> => {
  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=A`;
  const response = await fetch(url, { headers: { accept: "application/dns-json" } });
  if (!response.ok) {
    throw new Error(`DNS query for ${name} failed: HTTP ${response.status}`);
  }
  const parsed = Option.getOrUndefined(
    Schema.decodeUnknownOption(DnsResponse)(await response.json()),
  );
  if (parsed === undefined) {
    throw new Error(`Malformed DNS response for ${name}`);
  }
  if (parsed.Status === 3) throw notFound(name);
  if (parsed.Status !== 0) {
    throw new Error(`DNS query for ${name} failed: status ${parsed.Status}`);
  }
  const addresses = (parsed.Answer ?? [])
    .filter((answer) => answer.type === 1 && IPV4_PATTERN.test(answer.data))
    .map((answer) => answer.data);
  if (addresses.length === 0) throw notFound(name);
  return addresses;
};

/**
 * One guest TCP connection over a raw Workers TCP socket (`secureTransport:
 * "off"`): the guest terminates its own TLS. Reads pump only while unpaused,
 * carrying NetStack's pause/resume flow control to the socket.
 */
class SocketConnection implements NetConnection {
  private readonly socket: Socket;
  private readonly events: NetConnectionEvents;
  private readonly writer: WritableStreamDefaultWriter<Uint8Array>;
  private bufferedBytes = 0;
  private isPaused = false;
  private resumeWaiter: (() => void) | undefined;
  private isClosed = false;
  private isEnded = false;

  constructor(socket: Socket, events: NetConnectionEvents) {
    this.socket = socket;
    this.events = events;
    this.writer = socket.writable.getWriter();
    void this.pump(socket.readable.getReader());
    void socket.opened.then(
      () => {
        if (!this.isClosed) this.events.onConnect();
      },
      (cause: unknown) => this.fail(toError(cause)),
    );
    void socket.closed.then(
      () => this.fail(null),
      (cause: unknown) => this.fail(toError(cause)),
    );
  }

  get buffered(): number {
    return this.bufferedBytes;
  }

  write(data: Uint8Array): void {
    if (this.isClosed) return;
    // Copy: the caller may reuse the buffer as soon as write returns.
    const copy = new Uint8Array(data);
    this.bufferedBytes += copy.byteLength;
    void this.writer
      .write(copy)
      .then(() => {
        this.bufferedBytes -= copy.byteLength;
        if (!this.isClosed && this.bufferedBytes === 0) this.events.onDrain();
      })
      .catch((cause: unknown) => this.fail(toError(cause)));
  }

  end(): void {
    if (this.isClosed || this.isEnded) return;
    this.isEnded = true;
    void this.writer.close().catch((cause: unknown) => this.fail(toError(cause)));
  }

  destroy(): void {
    this.isClosed = true;
    this.resumeWaiter?.();
    this.resumeWaiter = undefined;
    void this.socket.close().catch(() => undefined);
  }

  pause(): void {
    this.isPaused = true;
  }

  resume(): void {
    this.isPaused = false;
    this.resumeWaiter?.();
    this.resumeWaiter = undefined;
  }

  private async pump(reader: ReadableStreamDefaultReader<Uint8Array>): Promise<void> {
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) {
          if (!this.isClosed) this.events.onEnd();
          return;
        }
        if (this.isPaused) {
          await new Promise<void>((resolve) => {
            this.resumeWaiter = resolve;
          });
        }
        if (this.isClosed) return;
        this.events.onData(value);
      }
    } catch (cause) {
      this.fail(toError(cause));
    }
  }

  private fail(error: Error | null): void {
    if (this.isClosed) return;
    this.isClosed = true;
    this.resumeWaiter?.();
    this.resumeWaiter = undefined;
    this.events.onClose(error);
  }
}

/**
 * NetBackend on Workers primitives for outbound guest traffic (apk, the Rex
 * installer, Tailscale over DERP/TCP). Guest UDP has no backend.
 */
export const workersNetBackend = (): NetBackend => ({
  connect: (addr, events) => {
    if (addr.host === ACME_PROXY_HOST && addr.port === ACME_PROXY_PORT) {
      return new AcmeProxyConnection(ACME_API_ORIGIN, events);
    }
    const socket = connect(
      { hostname: addr.host, port: addr.port },
      { secureTransport: "off", allowHalfOpen: true },
    );
    return new SocketConnection(socket, events);
  },
  lookup: lookupIpv4,
});
