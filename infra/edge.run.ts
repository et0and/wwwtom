import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";
import { Stack } from "alchemy/Stack";
import { adopt } from "alchemy/AdoptPolicy";

const ZONES = [
  { name: "tom.so", zoneId: "d431d14124866e4d3fff6cdd5b727926" },
  { name: "sophie.st", zoneId: "f9fdf74d0ac40a9cc01dc4c8cfa5af6a" },
] as const;

type ZoneRef = (typeof ZONES)[number];

const adoptZone = (zone: ZoneRef) =>
  Cloudflare.Zone.Zone(`Zone-${zone.zoneId}`, { name: zone.name }).pipe(adopt(true));

const CREDENTIAL_PATHS = [
  ".env",
  "/.git",
  "/.svn",
  "/.ssh",
  "/.aws",
  "/.dev.vars",
  "/.htpasswd",
  "/.npmrc",
  "/.s3cfg",
  "/.zshrc",
  "/.bashrc",
  "/.netrc",
  "/_netrc",
  "/.pgpass",
  ".pem",
  ".key",
  "id_rsa",
  "id_ed25519",
  ".p12",
  ".pfx",
  "private-key",
  "private_key",
  "id_dsa",
  "id_ecdsa",
  "credentials.json",
  "docker/config.json",
  "proc/self/environ",
  "service-account",
  "serviceaccount",
  "cargo/credentials",
  "sa.json",
  "secrets.",
  "auth.json",
  "token.json",
  ".my.cnf",
  "settings.py",
  "database.yml",
  ".pypirc",
  "gem/credentials",
  "kube/config",
  "kubeconfig",
  "sftp-config",
  "vscode/sftp.json",
  "aws/credentials",
  "gcp-key.json",
  "firebase-admin",
  "terraform.tfvars",
] as const;

const PROBE_PATHS = [
  "/.ds_store",
  "/.dockerenv",
  "/.hg",
  "/.bzr",
  "/.idea",
  "/wp-",
  ".php",
  ".htaccess",
  "web.config",
  "/administrator",
  "/phpmyadmin",
  "/adminer",
  "/admin",
  "/phpinfo",
  "/server-status",
  "/actuator",
  "/config.json",
  ".sql",
  ".bak",
  ".old",
  "tfstate",
  "docker-compose",
  "backup",
  "composer.lock",
  "pipfile.lock",
  "@vite",
  "/claude.md",
  "/agents.md",
  "/readme.md",
  "/jenkinsfile",
  "mcp.json",
  "/.claude",
  "claude.json",
] as const;

const pathContains = (paths: ReadonlyArray<string>): string =>
  paths.map((path) => `lower(http.request.uri.path) contains "${path}"`).join(" or ");

const ASSET_EXTENSIONS = [
  "js",
  "mjs",
  "css",
  "png",
  "jpg",
  "jpeg",
  "gif",
  "svg",
  "webp",
  "avif",
  "ico",
  "woff",
  "woff2",
  "ttf",
  "map",
] as const;

const IS_ASSET_PATH = `http.request.uri.path.extension in {${ASSET_EXTENSIONS.map(
  (extension) => `"${extension}"`,
).join(" ")}}`;

const probeRuleset = (zone: Cloudflare.Zone.Zone, zoneId: string) =>
  Cloudflare.Ruleset.Ruleset(`EdgeProbeRules-${zoneId}`, {
    zone,
    phase: "http_request_firewall_custom",
    description:
      "Answer reconnaissance probes at the edge: credential files, VCS metadata, WordPress paths, admin panels, backups.",
    rules: [
      {
        description: "Retire preview.tom.so: the orphaned Worker answers 200 for every path",
        expression: 'lower(http.host) eq "preview.tom.so"',
        action: "block",
      },
      {
        description: "Block credential and key material paths",
        expression: pathContains(CREDENTIAL_PATHS),
        action: "block",
      },
      {
        description: "Block the remaining probe surface",
        expression: pathContains(PROBE_PATHS),
        action: "block",
      },
      {
        description: "Retire payload.tom.so: the retired Payload CMS still answers /admin",
        expression: 'lower(http.host) eq "payload.tom.so"',
        action: "block",
      },
      {
        description: "Block malformed slash and backslash paths",
        expression: String.raw`raw.http.request.uri.path contains "//" or raw.http.request.uri.path contains "\\"`,
        action: "block",
      },
    ],
  });

const rateLimitRuleset = (zone: Cloudflare.Zone.Zone, zoneId: string) =>
  Cloudflare.Ruleset.Ruleset(`EdgeRateLimit-${zoneId}`, {
    zone,
    phase: "http_ratelimit",
    description: "Blunt sustained per-IP scanning and credential brute force.",
    rules: [
      {
        description: "Rate limit non-asset requests per IP",
        expression: `not (${IS_ASSET_PATH})`,
        action: "block",
        ratelimit: {
          characteristics: ["ip.src", "cf.colo.id"],
          period: 10,
          requestsPerPeriod: 20,
          mitigationTimeout: 10,
        },
      },
    ],
  });

export default Stack(
  "wwwtom-edge",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const rulesets = yield* Effect.forEach(ZONES, (ref) =>
      Effect.gen(function* () {
        const zone = yield* adoptZone(ref);
        const probes = yield* probeRuleset(zone, ref.zoneId);
        const rateLimit = yield* rateLimitRuleset(zone, ref.zoneId);
        return {
          zone: ref.name,
          probeRulesetId: probes.rulesetId,
          rateLimitRulesetId: rateLimit.rulesetId,
        };
      }),
    );

    return { rulesets };
  }),
);
