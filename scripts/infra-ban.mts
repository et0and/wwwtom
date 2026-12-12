/**
 * Infra ban: temporarily block the loudest scanner IPs with Cloudflare IP
 * Access Rules, and remove expired ones.
 *
 * Cloudflare access rules have no TTL, so each rule's note carries the expiry
 * (`infra-ban:<ISO timestamp> probes=<count>`). Every run removes expired
 * rules before adding new ones, which makes the ban temporary without a
 * separate cleanup job.
 *
 * The job reads the same probe families as `scripts/infra-scan.mts`, counts
 * them per client IP over the window, and only bans IPs above the threshold.
 * Cloudflare's egress ranges and private addresses are skipped: the account's
 * own Worker subrequests must never be banned.
 *
 * Run:
 *   node scripts/infra-ban.mts --dry-run
 *   node scripts/infra-ban.mts --apply --since=1h --ttl=6h
 *
 * Env:
 *   CLOUDFLARE_API_TOKEN   needs Account: Read, Account Analytics: Read,
 *                          Zone: Read and Account Firewall Access Rules: Edit
 *   CLOUDFLARE_ACCOUNT_ID  else discovered from GET /accounts
 */

import { readFile } from "node:fs/promises";
import { isIP } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";

const API = "https://api.cloudflare.com/client/v4";
const GRAPHQL_URL = `${API}/graphql`;
const USER_AGENT = "wwwtom-infra-ban/1.0 (+https://github.com/et0and/wwwtom)";

/** Zones this repo owns. Keep in sync with `infra/edge.run.ts`. */
const ZONES = [
  { name: "tom.so", zoneId: "d431d14124866e4d3fff6cdd5b727926" },
  { name: "sophie.st", zoneId: "f9fdf74d0ac40a9cc01dc4c8cfa5af6a" },
] as const;

type ZoneRef = (typeof ZONES)[number];

/**
 * Probe families the ban job counts. These mirror the high-signal patterns in
 * `scripts/infra-scan.mts`; the ban only needs enough signal to separate a
 * scanner from a crawler, so the full report list is not required.
 */
const PROBE_LIKES = [
  "%.env%",
  "%.git%",
  "%.svn%",
  "%wp-%",
  "%config%.php%",
  "%phpmyadmin%",
  "%adminer%",
  "%backup%",
  "%phpinfo%",
  "%id_rsa%",
  "%aws/credentials%",
  "%tfstate%",
  "%docker-compose%",
  "%.ds_store%",
  "%/admin%",
] as const;

const OWN_HOST_SUFFIXES = ["tom.so", "sophie.st"] as const;
const BAN_PREFIX = "infra-ban:";

type Args = {
  sinceMs: number;
  ttlMs: number;
  minProbes: number;
  maxNew: number;
  maxActive: number;
  apply: boolean;
};

type Candidate = { readonly ip: string; readonly count: number };

type AccessRule = {
  readonly id: string;
  readonly mode: string;
  readonly configuration: { readonly target: string; readonly value: string };
  readonly notes?: string;
};

type ApiBody<T> = {
  readonly result?: T;
  readonly result_info?: { readonly total_pages?: number };
  readonly success?: boolean;
  readonly errors?: ReadonlyArray<{ readonly code?: number; readonly message?: string }>;
};

type AnalyticsGroup = {
  readonly count: number;
  readonly dimensions: {
    readonly clientIP?: string;
  };
};

type AnalyticsBody = {
  readonly data?: {
    readonly viewer: {
      readonly accounts: ReadonlyArray<{ readonly groups: ReadonlyArray<AnalyticsGroup> }>;
    };
  };
  readonly errors?: ReadonlyArray<{ readonly message: string }> | null;
};

const HELP = `Usage: node scripts/infra-ban.mts [options]

  --apply              create and delete rules (default: dry run)
  --since=<window>     probe lookback: 15m/1h/6h/24h (default 1h)
  --ttl=<window>       ban duration: 15m/1h/6h/24h (default 6h)
  --min-probes=<n>     minimum probe requests per IP (default 200)
  --max-new=<n>        new rules per zone per run (default 5)
  --max-active=<n>     active infra rules per zone (default 10)
  --help               show this message
`;

const parseDuration = (raw: string): number | null => {
  const match = /^(\d+)([mhd])$/.exec(raw.trim());
  const value = match?.[1];
  const unit = match?.[2];
  if (value === undefined || unit === undefined) return null;
  const scale = unit === "m" ? 60_000 : unit === "h" ? 3_600_000 : 86_400_000;
  return Number(value) * scale;
};

const windowLabel = (ms: number): string =>
  ms < 3_600_000
    ? `${ms / 60_000}m`
    : ms < 86_400_000
      ? `${ms / 3_600_000}h`
      : `${ms / 86_400_000}d`;

const parseCount = (raw: string, flag: string): number => {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${flag} expects a non-negative integer, got "${raw}"`);
  }
  return value;
};

const parseArgs = (argv: ReadonlyArray<string>): Args | null => {
  const args: Args = {
    sinceMs: 3_600_000,
    ttlMs: 6 * 3_600_000,
    minProbes: 200,
    maxNew: 5,
    maxActive: 10,
    apply: false,
  };
  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") {
      process.stdout.write(HELP);
      return null;
    }
    if (arg === "--apply") {
      args.apply = true;
      continue;
    }
    if (arg === "--dry-run") {
      args.apply = false;
      continue;
    }
    const since = /^--since=(.+)$/.exec(arg)?.[1];
    if (since !== undefined) {
      const ms = parseDuration(since);
      if (ms === null) throw new Error(`--since expects 15m/1h/6h/24h, got "${since}"`);
      args.sinceMs = ms;
      continue;
    }
    const ttl = /^--ttl=(.+)$/.exec(arg)?.[1];
    if (ttl !== undefined) {
      const ms = parseDuration(ttl);
      if (ms === null) throw new Error(`--ttl expects 15m/1h/6h/24h, got "${ttl}"`);
      args.ttlMs = ms;
      continue;
    }
    const minProbes = /^--min-probes=(.+)$/.exec(arg)?.[1];
    if (minProbes !== undefined) {
      args.minProbes = parseCount(minProbes, "--min-probes");
      if (args.minProbes < 1) throw new Error("--min-probes must be at least 1");
      continue;
    }
    const maxNew = /^--max-new=(.+)$/.exec(arg)?.[1];
    if (maxNew !== undefined) {
      args.maxNew = parseCount(maxNew, "--max-new");
      continue;
    }
    const maxActive = /^--max-active=(.+)$/.exec(arg)?.[1];
    if (maxActive !== undefined) {
      args.maxActive = parseCount(maxActive, "--max-active");
      continue;
    }
    throw new Error(`unknown argument "${arg}" (try --help)`);
  }
  return args;
};

/** The local wrangler OAuth token, for interactive runs. */
const readWranglerToken = async (): Promise<string | null> => {
  const candidates = [
    join(homedir(), "Library", "Preferences", ".wrangler", "config", "default.toml"),
    join(homedir(), ".wrangler", "config", "default.toml"),
    join(
      process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"),
      ".wrangler",
      "config",
      "default.toml",
    ),
  ];
  for (const path of candidates) {
    const contents = await readFile(path, "utf8").catch(() => null);
    const token =
      contents === null ? undefined : /^\s*oauth_token\s*=\s*"([^"]+)"/m.exec(contents)?.[1];
    if (token !== undefined) return token;
  }
  return null;
};

const resolveToken = async (): Promise<string> => {
  const fromEnv = process.env.CLOUDFLARE_API_TOKEN ?? process.env.CF_API_TOKEN;
  if (fromEnv) return fromEnv;
  const fromWrangler = await readWranglerToken();
  if (fromWrangler) return fromWrangler;
  throw new Error(
    "no Cloudflare token: set CLOUDFLARE_API_TOKEN, or run `wrangler login` on this machine",
  );
};

type RequestInit = { readonly method?: string; readonly body?: string };

async function requestJson<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "User-Agent": USER_AGENT,
  };
  if (init?.body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(url, {
    method: init?.method ?? "GET",
    headers,
    ...(init?.body === undefined ? {} : { body: init.body }),
  });
  const text = await response.text();
  const body = (text === "" ? {} : JSON.parse(text)) as T;
  if (!response.ok) throw new Error(`${url} responded ${response.status}: ${text}`);
  return body;
}

function api<T>(path: string, token: string, init?: RequestInit): Promise<ApiBody<T>> {
  return requestJson<ApiBody<T>>(`${API}${path}`, token, init);
}

function graphql<T>(query: string, token: string): Promise<T> {
  return requestJson<T>(GRAPHQL_URL, token, {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

const resolveAccountId = async (token: string): Promise<string> => {
  const fromEnv = process.env.CLOUDFLARE_ACCOUNT_ID ?? process.env.CF_ACCOUNT_ID;
  if (fromEnv) return fromEnv;
  const body = await api<ReadonlyArray<{ readonly id: string }>>("/accounts", token);
  const account = body.result?.[0];
  if (!account) throw new Error("the token can read no accounts; set CLOUDFLARE_ACCOUNT_ID");
  return account.id;
};

const hostClauses = (hostname: string): ReadonlyArray<string> => [
  `{ clientRequestHTTPHost: "${hostname}" }`,
  `{ clientRequestHTTPHost_like: "${hostname}:%" }`,
  `{ clientRequestHTTPHost_like: "%.${hostname}" }`,
  `{ clientRequestHTTPHost_like: "%.${hostname}:%" }`,
];

const OWN_HOST_CLAUSES = OWN_HOST_SUFFIXES.flatMap(hostClauses);
const PROBE_CLAUSES = PROBE_LIKES.map((like) => `{ clientRequestPath_like: "${like}" }`);

const isPrivateV4 = (ip: string): boolean => {
  const [a = 0, b = 0] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
};

/** Cloudflare's published egress ranges; the account's own traffic must not be banned. */
const CLOUDFLARE_V4_RANGES = [
  "173.245.48.0/20",
  "103.21.244.0/22",
  "103.22.200.0/22",
  "103.31.4.0/22",
  "141.101.64.0/18",
  "108.162.192.0/18",
  "190.93.240.0/20",
  "188.114.96.0/20",
  "197.234.240.0/22",
  "198.41.128.0/17",
  "162.158.0.0/15",
  "104.16.0.0/13",
  "104.24.0.0/14",
  "172.64.0.0/13",
  "131.0.72.0/22",
] as const;

const CLOUDFLARE_V6_RANGES = [
  "2400:cb00::/32",
  "2606:4700::/32",
  "2803:f800::/32",
  "2405:b500::/32",
  "2405:8100::/32",
  "2a06:98c0::/29",
  "2c0f:f248::/32",
] as const;

const PRIVATE_V6_RANGES = ["fc00::/7", "fe80::/10"] as const;

const v4ToNumber = (ip: string): number | null => {
  const octets = ip.split(".").map(Number);
  if (octets.length !== 4) return null;
  if (octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) return null;
  const [a = 0, b = 0, c = 0, d = 0] = octets;
  return a * 2 ** 24 + b * 2 ** 16 + c * 2 ** 8 + d;
};

/** Expand an IPv6 address to eight 16-bit groups, including `::` and IPv4 tails. */
const v6ToGroups = (ip: string): ReadonlyArray<number> | null => {
  const address = ip.split("%")[0] ?? "";
  const halves = address.split("::");
  if (halves.length > 2) return null;

  const parseGroups = (part: string): ReadonlyArray<number> | null => {
    if (part === "") return [];
    const groups: Array<number> = [];
    for (const group of part.split(":")) {
      if (group.includes(".")) {
        const v4 = v4ToNumber(group);
        if (v4 === null) return null;
        groups.push(Math.floor(v4 / 2 ** 16), v4 % 2 ** 16);
        continue;
      }
      const value = Number.parseInt(group, 16);
      if (!Number.isInteger(value) || value < 0 || value > 0xffff) return null;
      groups.push(value);
    }
    return groups;
  };

  const head = parseGroups(halves[0] ?? "");
  const tail = halves.length === 2 ? parseGroups(halves[1] ?? "") : [];
  if (head === null || tail === null) return null;
  if (halves.length === 1) return head.length === 8 ? head : null;
  const missing = 8 - head.length - tail.length;
  if (missing < 0) return null;
  return [...head, ...Array<number>(missing).fill(0), ...tail];
};

const v6ToBigInt = (ip: string): bigint | null => {
  const groups = v6ToGroups(ip);
  if (groups === null) return null;
  return groups.reduce((value, group) => (value << 16n) | BigInt(group), 0n);
};

const isInCidr = (ip: string, cidr: string): boolean => {
  const [network, rawPrefix] = cidr.split("/");
  if (network === undefined || rawPrefix === undefined) return false;
  const prefix = Number(rawPrefix);
  const family = isIP(ip);
  if (!Number.isInteger(prefix) || isIP(network) !== family) return false;

  if (family === 4) {
    const value = v4ToNumber(ip);
    const base = v4ToNumber(network);
    if (value === null || base === null) return false;
    if (prefix === 0) return true;
    const mask = (0xffffffff << (32 - prefix)) >>> 0;
    return (value & mask) >>> 0 === (base & mask) >>> 0;
  }

  if (family === 6) {
    const value = v6ToBigInt(ip);
    const base = v6ToBigInt(network);
    if (value === null || base === null) return false;
    if (prefix === 0) return true;
    const mask = ((1n << BigInt(prefix)) - 1n) << BigInt(128 - prefix);
    return (value & mask) === (base & mask);
  }

  return false;
};

const isCloudflareEgress = (ip: string): boolean =>
  CLOUDFLARE_V4_RANGES.some((range) => isInCidr(ip, range)) ||
  CLOUDFLARE_V6_RANGES.some((range) => isInCidr(ip, range));

/**
 * Cloudflare egress and private addresses must never be banned: the former is
 * the account's own Worker traffic, the latter cannot be a real client.
 */
const isSkippedIp = (ip: string): boolean => {
  const normalized = ip.toLowerCase();
  const version = isIP(normalized);
  if (version === 0) return true;
  if (version === 6) {
    return (
      normalized === "::1" ||
      PRIVATE_V6_RANGES.some((range) => isInCidr(normalized, range)) ||
      isCloudflareEgress(normalized)
    );
  }
  return isCloudflareEgress(normalized) || isPrivateV4(normalized);
};

const topProbeIps = async (
  accountId: string,
  token: string,
  args: Args,
): Promise<ReadonlyArray<Candidate>> => {
  const sinceIso = new Date(Date.now() - args.sinceMs).toISOString();
  const query = `query {
    viewer {
      accounts(filter: { accountTag: "${accountId}" }) {
        groups: httpRequestsAdaptiveGroups(
          limit: 100,
          filter: {
            datetime_geq: "${sinceIso}",
            // Cloudflare product traffic (Workers subrequests, purges) is not
            // an eyeball client, so it is never a ban candidate.
            requestSource: "eyeball",
            AND: [
              { OR: [${OWN_HOST_CLAUSES.join(", ")}] },
              { OR: [${PROBE_CLAUSES.join(", ")}] }
            ]
          },
          orderBy: [count_DESC]
        ) {
          count
          dimensions {
            clientIP
          }
        }
      }
    }
  }`;

  const body = await graphql<AnalyticsBody>(query, token);
  if (body.errors !== undefined && body.errors !== null && body.errors.length > 0) {
    throw new Error(
      `analytics query failed: ${body.errors.map((error) => error.message).join("; ")}`,
    );
  }

  const groups = body.data?.viewer.accounts[0]?.groups ?? [];
  const seen = new Set<string>();
  const candidates: Candidate[] = [];
  for (const group of groups) {
    const ip = group.dimensions.clientIP;
    if (ip === undefined || seen.has(ip)) continue;
    if (group.count < args.minProbes || isSkippedIp(ip)) continue;
    seen.add(ip);
    candidates.push({ ip, count: group.count });
  }
  return candidates;
};

const listAccessRules = async (
  zoneId: string,
  token: string,
): Promise<ReadonlyArray<AccessRule>> => {
  const rules: AccessRule[] = [];
  // A zone should never have 1,000 access rules; cap pagination so a broken
  // result_info cannot make the job loop forever.
  for (const page of Array.from({ length: 10 }, (_, index) => index + 1)) {
    const body = await api<ReadonlyArray<AccessRule>>(
      `/zones/${zoneId}/firewall/access_rules/rules?per_page=100&page=${page}`,
      token,
    );
    rules.push(...(body.result ?? []));
    if (page >= (body.result_info?.total_pages ?? 1)) break;
  }
  return rules;
};

const createAccessRule = async (
  zone: ZoneRef,
  ip: string,
  notes: string,
  token: string,
): Promise<void> => {
  await api<AccessRule>(`/zones/${zone.zoneId}/firewall/access_rules/rules`, token, {
    method: "POST",
    body: JSON.stringify({
      mode: "block",
      configuration: { target: isIP(ip) === 6 ? "ip6" : "ip", value: ip },
      notes,
    }),
  });
};

const deleteAccessRule = async (zoneId: string, ruleId: string, token: string): Promise<void> => {
  await api<null>(`/zones/${zoneId}/firewall/access_rules/rules/${ruleId}`, token, {
    method: "DELETE",
  });
};

const isInfraBan = (rule: AccessRule): boolean => (rule.notes ?? "").startsWith(BAN_PREFIX);

const expiryOf = (rule: AccessRule): number | null => {
  const raw = (rule.notes ?? "").slice(BAN_PREFIX.length).split(" ")[0];
  if (raw === undefined || raw === "") return null;
  const time = Date.parse(raw);
  return Number.isFinite(time) ? time : null;
};

const applyZone = async (
  zone: ZoneRef,
  candidates: ReadonlyArray<Candidate>,
  args: Args,
  token: string,
  now: number,
): Promise<void> => {
  const rules = await listAccessRules(zone.zoneId, token).catch((cause: unknown) => {
    if (args.apply) throw cause;
    const message = cause instanceof Error ? cause.message : String(cause);
    console.warn(`cannot read ${zone.name} access rules: ${message}`);
    console.warn(
      "dry run continues with candidates only; apply needs Account Firewall Access Rules: Edit",
    );
    return [] as ReadonlyArray<AccessRule>;
  });

  const expired = rules.filter(
    (rule) => isInfraBan(rule) && (expiryOf(rule) ?? Number.POSITIVE_INFINITY) <= now,
  );
  const expiredIds = new Set(expired.map((rule) => rule.id));
  const remaining = rules.filter((rule) => !expiredIds.has(rule.id));

  for (const rule of expired) {
    if (args.apply) await deleteAccessRule(zone.zoneId, rule.id, token);
  }

  const active = remaining.filter(isInfraBan);
  const existing = new Set(remaining.map((rule) => rule.configuration.value));
  const capacity = Math.max(0, args.maxActive - active.length);
  const toBan = candidates
    .filter((candidate) => !existing.has(candidate.ip))
    .slice(0, Math.min(args.maxNew, capacity));

  for (const candidate of toBan) {
    if (!args.apply) continue;
    const expiresAt = new Date(now + args.ttlMs).toISOString();
    await createAccessRule(
      zone,
      candidate.ip,
      `${BAN_PREFIX}${expiresAt} probes=${candidate.count}`,
      token,
    );
  }

  console.log(
    `${zone.name}: ${expired.length} expired, ${toBan.length} ${args.apply ? "banned" : "would ban"}, ${active.length + toBan.length} ${args.apply ? "active" : "would be active"}`,
  );
  for (const candidate of toBan) {
    console.log(
      `  ${args.apply ? "banned" : "would ban"} ${candidate.ip} (${candidate.count} probes)`,
    );
  }
};

const main = async (): Promise<void> => {
  const args = parseArgs(process.argv.slice(2));
  if (args === null) return;

  const token = await resolveToken();
  const accountId = await resolveAccountId(token);
  const candidates = await topProbeIps(accountId, token, args);

  console.log(
    `infra-ban — ${args.apply ? "apply" : "dry run"}; window ${windowLabel(args.sinceMs)}, ttl ${windowLabel(args.ttlMs)}, min ${args.minProbes} probes`,
  );
  console.log(`candidates: ${candidates.length}`);
  for (const candidate of candidates) console.log(`  ${candidate.ip} ${candidate.count}`);

  const now = Date.now();
  for (const zone of ZONES) await applyZone(zone, candidates, args, token, now);

  if (!args.apply) console.log("dry run: no rules changed.");
};

main().then(
  () => undefined,
  (cause) => {
    const message = cause instanceof Error ? cause.message : String(cause);
    console.error(`infra-ban failed: ${message}`);
    if (/\b403\b|10000|Authentication/.test(message)) {
      console.error(
        "the token needs Account: Read, Account Analytics: Read, Zone: Read and Account Firewall Access Rules: Edit",
      );
    }
    process.exit(1);
  },
);
