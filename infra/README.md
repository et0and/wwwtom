# @tom/infra

Cloudflare infrastructure for `wwwtom`, managed with Alchemy V2 and
Effect V4.

## Managed apps

- `apps/web`: SolidStart 2, built by `Cloudflare.Website.Vite`
- `apps/sophie`: Sophie SSR blog, built by `Cloudflare.Website.Vite`
- `apps/yufu`: Effect UI SPA, built by `Cloudflare.Website.Vite`
- `apps/editor`: Camus CMS SPA for Sophie, built by `Cloudflare.Website.Vite` (Tom's instance is retired)
- `apps/api`: Elysia Worker (Tom + Sophie tenants via `TENANT`; isolated per stage: Tom D1 for Better Auth sessions, Sophie D1+R2 for CMS; CMS routes are Sophie-only)
- `apps/adapter`: Elysia BFF Worker (integrations: arena, auth, cms, guestbook, github, image, og; arena + guestbook are Tom-only, cms is Sophie-only)
- `turbo`: KV-backed Turborepo remote cache (`turbo.infra.tom.so`) for CI/CD
- `storybook`: static TomUI component catalog, built from `packages/ui`
- `runner`: ephemeral GitHub Actions runners on Cloudflare Sandboxes (container-backed DO; source + image live in `infra/runner`)
- `rex`: a real Linux machine (unkernel Alpine guest) in one Durable Object, running a Rex personal server joined to the tailnet (source in `infra/rex`)
- `edge`: zone-level WAF and rate limiting rules for `tom.so` and `sophie.st` (`edge.run.ts`)

The `production` stage adopts the existing resources instead of replacing
them:

- `wwwtom` on `tom.so`
- `apitom` on `api.tom.so`
- `guestbook-hyperdrive`

Other explicit stages create isolated resources automatically.

## Deploy

From the repository root:

```bash
# Existing production resources and domains
ALCHEMY_STAGE=production pnpm deploy

# Isolated non-production resources
ALCHEMY_STAGE=dev pnpm deploy
ALCHEMY_STAGE=staging pnpm deploy

# Deploy one stack
pnpm deploy:shared
pnpm deploy:turbo
pnpm deploy:api
pnpm deploy:adapter
pnpm deploy:web
pnpm deploy:sophie
pnpm deploy:yufu
pnpm deploy:storybook

# Auxiliary stacks, never part of the `deploy` chain
pnpm deploy:edge
pnpm deploy:runner
pnpm deploy:preview
```

Deployment order is
`shared -> turbo -> api -> adapter -> web -> sophie -> yufu -> storybook`;
`pnpm deploy` runs exactly that chain. `yufu` is a client-only Effect UI SPA:
production is `yufu.tom.so`; other stages get `{stage}-yufu.tom.so`. The zone-level
`edge` stack deploys separately, from
a production dispatch only (see Edge protection). Storybook previews use the
same `deploy:storybook` script from their own workflow.

The `runner` stack is on-demand infrastructure, not part of the default
`deploy` chain. `POST /runners` starts one ephemeral GitHub Actions runner:

```sh
curl --fail-with-body \
  --request POST \
  --header "Authorization: Bearer $CONTROL_TOKEN" \
  https://runner.tom.so/runners
```

Target it from a workflow with `runs-on: cloudflare-sandbox`. Each runner
registers with GitHub, accepts one job, then calls back to destroy its own
sandbox.

`pnpm destroy` tears down the current stage in reverse order
(`yufu -> storybook -> sophie -> web -> editor -> adapter -> api -> turbo -> shared`).
`editor` is destroy-only: Tom's editor stack is retired, but a stage may still
own its old Worker, so teardown removes it after `web`.

Local dev for the adapter (workerd + real bindings from `alchemy dev`):

```bash
pnpm dev:adapter
```

The adapter runs on `http://localhost:8788`; local secrets are split out of the
Infisical `TOM_SECRETS` bundle because Secrets Store bindings are not supported
in local mode.

## Rex kernel

The `rex` stack runs a full Linux guest inside one SQLite Durable Object:
the `unkernel` kernel wasm (Linux 7.x compiled to WebAssembly) booting the
Alpine image, cached whole in SQLite, with a persistent data disk made of
4 KiB chunks in the same storage. On boot the guest installs the Rex
binary into the data disk and starts a personal server with Rex's built-in
Tailscale (`--tailscale`), so the machine is a device on your tailnet:
connect with `rex -S https://rex.<tailnet>.ts.net`. Guest outbound traffic
(apk, Tailscale coordination/DERP) rides a Workers-native backend: raw TCP
sockets for connections, DNS-over-HTTPS for lookups. The Rex release archive
redirects to a Cloudflare-proxied host that guest raw sockets cannot reach,
so the Worker fetches the archive, streams it into temporary SQLite chunks,
and mounts it read-only in the guest for installation.

- The production worker lives at `https://rex.tom.so`; other stages get
  `{stage}-rex.tom.so`. The domain is only the control plane (below). Rex
  itself is reached over the tailnet, never through this hostname.
- Every route except `GET /health` requires `Authorization: Bearer
<CONTROL_TOKEN>` (the same bundle secret the runner uses):
  `POST /rex/boot` boots the guest (if needed) and ensures Rex is
  installed and serving, `GET /rex/status` reports boot state, the Rex
  server status text and its tailnet address, `POST /rex/exec`
  (`{ "command": "..." }`) runs a shell command in the guest, and
  `POST /rex/stop` syncs the guest file systems and powers it off. Output is
  truncated at 32 KiB; a command that writes more than 1 MiB to either stream
  is killed.
- `TAILSCALE_AUTH_KEY` in the bundle is the one-time auth key for the
  guest's first `rex server start --tailscale`; the rex worker reads it
  directly from `TOM_SECRETS` so other workers never materialize it. It is
  passed into the guest through an in-memory mount only; after the first
  login the node keys live on the data disk and later boots need no key.
  Without the key the guest still boots and installs Rex, but status reports
  no tailnet address.
- Eviction is a reboot, not a loss: blocks are committed to SQLite as the
  guest writes them, and a DO alarm (every minute) reboots the kernel and
  re-runs the idempotent install/start when the machine is down or Rex is not
  yet ensured. A running guest process does not survive eviction; files do.
- Guest memory is 48 MiB (`REX_MEMORY_MIB` in the stack env). The kernel
  runs interpreter-only (`jit: false`) to stay inside the isolate budget.

Deploy with `pnpm deploy:rex`; the production `Deploy` workflow also runs
it on manual dispatch. It is auxiliary: never part of the dev/staging deploy
chain. Local dev with `pnpm dev:rex` (workerd on
`http://localhost:8791`), then `curl -H "Authorization: Bearer
$CONTROL_TOKEN" -X POST localhost:8791/rex/boot`.

## Turbo remote cache

The `turbo` stack implements the Turborepo remote-cache protocol
(`/v8/artifacts/{hash}` GET/HEAD/PUT, `/v8/artifacts/status`, and
`/v8/artifacts/events`) on a Cloudflare KV namespace, so CI runs share task
artifacts and skip work that another run already did.

- The production worker lives at `https://turbo.infra.tom.so`; other stages
  get `{stage}-turbo.infra.tom.so`.
- Artifacts are gzip-compressed tarballs capped at Cloudflare KV's 25 MiB value
  limit (oversized uploads fail with 413) and expire after 7 days.
- Every route requires `Authorization: Bearer <token>`. The token is read from
  the TOM_SECRETS bundle as `TURBO_CACHE_TOKEN` (min length 32) and must also
  be stored as a GitHub Actions repository secret `TURBO_CACHE_TOKEN`.
- When `TURBO_CACHE_SIGNATURE_KEY` is in the bundle, uploads must include an
  `x-artifact-tag` header (base64 HMAC-SHA256 over `hash || teamId || body`)
  and the worker rejects unsigned or tampered artifacts with 401. This is
  Turbo's own signing scheme, so a leaked write token cannot poison the cache.
  The repo's `turbo.json` declares `remoteCache.signature: true`, which is the
  client-side switch that makes Turbo sign; Turbo reads the key itself from
  the `TURBO_REMOTE_CACHE_SIGNATURE_KEY` environment variable. Runtimes
  without the key get non-fatal remote-cache warnings, so local dev is
  unaffected until a machine opts in.

Point Turbo 2.x at it from CI or a local shell:

```bash
export TURBO_API=https://turbo.infra.tom.so
# Same value as the TURBO_CACHE_TOKEN entry in the TOM_SECRETS bundle.
export TURBO_TOKEN=<token>
export TURBO_TEAM=wwwtom  # required or Turbo keeps remote caching disabled
# Same value as the TURBO_CACHE_SIGNATURE_KEY bundle entry (Turbo's client-
# side name for the signing key; min 32 bytes when the key is enabled).
export TURBO_REMOTE_CACHE_SIGNATURE_KEY=<signature-key>
```

Local dev for the cache worker (workerd + real bindings from `alchemy dev`):

```bash
pnpm dev:turbo
```

The cache worker runs on `http://localhost:8790` by default. Deploy with
`pnpm deploy:turbo`.

`ALCHEMY_STAGE` is required. This prevents a command intended for production
from silently creating a new stage-specific Worker.

## Edge protection

`edge.run.ts` owns the zone-level rules that keep reconnaissance off the
origins entirely. A scanner's `.env`/`.git`/`.svn`/WordPress sweep is around a
third of all requests to this account, and none of it should reach a Worker.

Every Worker this repository deploys sets `workersDev: false`, so its custom
domain is the only public entry point. A workers.dev URL would bypass both the
custom rules and the per-IP rate limit.

- `http_request_firewall_custom`: credential and key-material paths
  (`CREDENTIAL_PATHS` in `edge.run.ts`), the remaining probe surface
  (`PROBE_PATHS`), raw paths containing `//` or a backslash, and the retired
  hosts `preview.tom.so` and `payload.tom.so` answer the default 403 block
  page. Cloudflare normalizes `http.request.uri.path` before custom rules run,
  so the malformed-path rule matches `raw.http.request.uri.path`. Custom
  response codes and bodies need a Pro plan, and both zones are Free, so the
  rules cannot set a 404 — the separate rule names keep credential probes
  visible in firewall analytics.
- `http_ratelimit`: one per-IP rule per zone (20 requests/10s on non-asset
  paths, 10s mitigation — the Free plan caps the counting period and
  mitigation timeout at 10s, so this preserves the original 120-per-minute
  budget). One rule only — the Free plan allows a single rate limiting rule
  per zone, so a second would fail to deploy. The Free plan also rejects the
  `matches` operator, so the asset exclusion checks
  `http.request.uri.path.extension` against a set of asset extensions. A
  Workers Paid subscription is account-level and does not change these zone
  entitlements.

The zones are referenced by id, never declared as resources here, so this
stack cannot adopt, rename or delete a zone. It does own both phase
entrypoints: rules added to those phases in the dashboard are overwritten on
the next deploy.

Rules live on the zone itself, so they are shared by every stage: exactly one
stage may own them. The deploy workflow runs this stack only on a production
dispatch (`if: github.event_name == 'workflow_dispatch' && inputs.stage ==
'production'`), and PR previews never run it — concurrent preview runs would
otherwise fight over the same ruleset.

Deploying this stack needs a token with **Zone WAF: Edit** and **Zone: Read**
(in addition to the account-level permissions the other stacks use). The
existing `CLOUDFLARE_API_TOKEN` must be granted those zone permissions, or the
production deploy fails at the "Deploy zone edge rules" step.

## Environment

Alchemy uses the Cloudflare credentials configured by `alchemy login`, or
`CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in CI. Set
`ALCHEMY_PASSWORD` to encrypt deployment state.

`infra/.dev.vars` is the default local deployment environment file. The
scripts preload it into `process.env`, which the stack uses to configure
providers. Set `ALCHEMY_ENV_FILE` to use another dotenv file in CI or locally.

### Secrets (Infisical → TOM_SECRETS)

The deploy-time `TOM_SECRETS` bundle is read from Infisical by the repo-local
`Infisical.SecretBundle` provider (`infra/secrets/infisical.ts`). The shared
Cloudflare Secrets Store still exposes the resulting JSON to Workers as
`TOM_SECRETS`, but no deploy reads `TOM_SECRETS` from the environment any more.

Create the Infisical project and a machine identity with read access to it.
Add the values below to the GitHub **environment** that deploys them: the
protected `production` environment, the `staging` environment, and the
`preview` environment. Do not keep production Infisical or Cloudflare values at
repository level. Previews use the `preview` environment and a throwaway
Infisical environment; see [Preview credentials](#preview-credentials).
`infra/.dev.vars` holds the same values locally.

- `INFISICAL_PROJECT_ID` — the project that holds the bundle.
- `INFISICAL_ENVIRONMENT` — the environment slug to read. Production and
  staging must hold the same value: that bundle is account-level and shared
  across stages, so a stage pointing elsewhere would overwrite production. The
  `preview` environment points at the throwaway environment instead.
- `INFISICAL_SITE_URL` (default `https://app.infisical.com`) — API origin for
  self-hosted Infisical.
- `INFISICAL_SECRET_PATH` (default `/`) — folder inside the environment.

**CI auth (GitHub OIDC).** Preferred in Actions, because no Infisical
credential is stored in GitHub. Add an **OIDC Auth** method to the machine
identity with discovery URL and issuer
`https://token.actions.githubusercontent.com`, subject
`repo:et0and/wwwtom:*`, and audience `https://github.com/et0and`. Then set:

- `INFISICAL_IDENTITY_ID` — the machine identity ID. It is not a secret.
- `INFISICAL_OIDC_AUDIENCE` — the same audience configured above.

The workflows already request the token with `permissions: id-token: write`.
When `INFISICAL_IDENTITY_ID` and the `ACTIONS_ID_TOKEN_REQUEST_*` variables
exist, the provider logs in with OIDC and ignores any client pair.

**Local auth (Universal Auth).** A developer machine has no GitHub OIDC token,
so `infra/.dev.vars` keeps Universal Auth:

- `INFISICAL_CLIENT_ID` / `INFISICAL_CLIENT_SECRET` — Universal Auth client
  credentials. They are held redacted and never appear in resource props or
  state.

Keep the Universal Auth method on the identity for local deploys. After OIDC
works in CI, delete the client ID and secret from the GitHub environments, not
from the identity. To roll back an OIDC cutover, unset
`INFISICAL_IDENTITY_ID` and the provider falls back to Universal Auth.

The bundle is the same flat JSON object it has always been:

```json
{
  "ARENA_TOKEN": "...",
  "DATABASE_URL": "postgresql://...",
  "TELEGRAM_BOT_TOKEN": "...",
  "TELEGRAM_CHAT_ID": "...",
  "INTERNAL_API_TOKEN": "...",
  "FRAME_DEVICE_TOKEN": "...",
  "GITHUB_TOKEN": "...",
  "GITHUB_CLIENT_ID": "...",
  "GITHUB_CLIENT_SECRET": "...",
  "GOOGLE_CLIENT_ID": "...",
  "GOOGLE_CLIENT_SECRET": "...",
  "BETTER_AUTH_SECRET": "...",
  "CMS_ADMIN_EMAILS": "tom@example.com",
  "TOM_CMS_ADMIN_EMAILS": "tom@example.com",
  "SOPHIE_CMS_ADMIN_EMAILS": "sophie@example.com",
  "SOPHIE_BETTER_AUTH_SECRET": "...",
  "SOPHIE_INTERNAL_API_TOKEN": "...",
  "CONTROL_TOKEN": "...",
  "TAILSCALE_AUTH_KEY": "tskey-auth-...",
  "TURBO_CACHE_TOKEN": "...",
  "TURBO_CACHE_SIGNATURE_KEY": "..."
}
```

One-time migration from the old environment-seeded secret:

1. Write every key of the old `TOM_SECRETS` JSON object into the Infisical
   project, environment and path the five variables point at, for example
   with `infisical secrets set --file /tmp/tom.env` (dotenv) or one
   `infisical secrets set KEY=value` per key. `infisical export --format=dotenv`
   prints the current Infisical folder for comparison.
2. Run `pnpm deploy:shared`. The bundle now comes from Infisical; the shared
   stack writes it to the Secrets Store as `TOM_SECRETS`.
3. Verify a worker still reads its secrets, then delete the old `TOM_SECRETS`
   GitHub secret.

The provider fails closed: an empty folder, a duplicate secret key, a malformed
response or a non-2xx Infisical response aborts the deploy before anything is
written. It never deletes or updates Infisical secrets.

A missing environment secret reaches the workflow as an empty string. Wait until
the five values exist before you rerun a failed preview or deploy. The first
symptom is `SchemaError(Expected string at ["INFISICAL_CLIENT_ID"])` while the
shared stack resolves its services.

Alchemy persists the bundle in state under a `Redacted` marker. `Redacted` hides
it from logs, not from state: the Cloudflare state store encrypts state at rest
with a key held in the account Secrets Store, so anyone who can read both the
store and its key can recover the bundle. Infisical's native Cloudflare Workers
sync (secrets delivered to the Worker at runtime) is the follow-up that removes
the value from state.

Per-tenant keys (`TOM_*`/`SOPHIE_*`) resolve under the shared names with
shared-value fallback, so existing deploys keep working until the distinct
keys are set. Explicit worker env wins over bundle values. Missing
`TOM_CMS_ADMIN_EMAILS`/`SOPHIE_CMS_ADMIN_EMAILS` fail the deploy (fail
closed); Sophie never inherits the shared allowlist.

`GITHUB_TOKEN` is a fine-grained PAT scoped to the target repository with
**Administration: write** permission (used to mint runner registration
tokens). `CONTROL_TOKEN` guards the runner and rex control endpoints;
generate a long random value of at least 32 characters.
`TAILSCALE_AUTH_KEY` is a one-time Tailscale auth key for the rex guest's
first tailnet join (see Rex kernel); without it the guest boots but never
appears on the tailnet.

`GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are the GitHub OAuth app
credentials for Tom sign-in (frame control and guestbook; distinct from the
runner `GITHUB_TOKEN`).
`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are the Google OAuth
credentials for Sophie CMS sign-in. `GOOGLE_OAUTH_CLIENTS` is an optional JSON
object mapping public Google OAuth client IDs to client secrets for the generic
`/oauth/google/token` and `/oauth/google/refresh` broker. Keep it in
`TOM_SECRETS`; never commit it.
`BETTER_AUTH_SECRET` signs sessions (min 32 chars; `openssl rand -base64 32`).
`CMS_ADMIN_EMAILS` is the comma-separated allowlist for sign-in; everyone else
is rejected before a user row is created.

`TURBO_CACHE_TOKEN` (bearer token for the turbo remote cache) and
`TURBO_CACHE_SIGNATURE_KEY` (artifact signature key, min 32 bytes) protect the
cache. Generate both with `openssl rand -hex 32`; store the same values as the
`TURBO_CACHE_TOKEN` and `TURBO_CACHE_SIGNATURE_KEY` GitHub Actions repository
secrets (`TURBO_REMOTE_CACHE_SIGNATURE_KEY` is Turbo's client-side name for the
latter).

`INTERNAL_API_TOKEN` is the shared secret the adapter presents as the
`x-internal-token` header when calling the API's protected routes
(`/og`, `/auth/*`, `/cms/*`). Generate a long random value; requests
without a matching token are rejected with 401.

`FRAME_DEVICE_TOKEN` guards the desk frame's `GET /frame/state` route.
Generate a long random value and put the same value in the firmware's
`include/config.h`. Without it the board stays on the are.na deck; the web
control page still works through the admin session.

`DATABASE_URL` is also used to configure the Hyperdrive origin. At runtime,
web code prefers the `HYPERDRIVE` binding’s connection string.

## Previews

When `PULL_REQUEST` is set, the `preview` stack posts or updates the single
consolidated GitHub comment (Web, Sophie, Yufu). It runs last in the preview chain,
so every link is live when it posts, and `ALCHEMY_STAGE=pr-<number>` names the
stage.

If an earlier preview stack fails, the deploy chain never reaches the comment
stack, so the workflow re-runs `deploy:preview` with `PREVIEW_STATUS=failure`.
That updates the same comment id to a failed-deploy body and marks the links
as possibly unavailable or stale; a later success overwrites it in place.
There is still exactly one consolidated comment per PR.

Preview stages own their Tom database. `wwwtom-cms-d1-pr-<n>` is created and
migrated with the stage and deleted by `destroy:api` when the PR closes; it
never reads or writes the shared dev database. It binds only Better Auth: Tom
CMS is retired, Tom R2 is dead, and no media bucket is declared. Dev and staging
keep Alchemy's generated names, and production keeps `tom-cms-v2`. The
`preview` stack itself owns only the GitHub comment and no Cloudflare resource;
the nightly sweep drops its comment-only state row for closed PRs.

Preview editors authenticate through the dev adapters: OAuth redirect
URIs are exact-match at Google/GitHub, so per-PR hosts can never be
registered. The dev APIs trust each PR's editor origin
(`pr-<n>-cms.tom.so`, `pr-<n>-cms.sophie.st`). Isolating the per-stage
database does not change those origins or the OAuth callbacks.

### Preview credentials

Previews run branch code, so they never receive production credentials.

- The `preview` GitHub environment points at a throwaway Infisical
  environment (for example `preview`) with an identity allowed to read only
  that environment and path. `pr-*` stages read that bundle at deploy time and
  bind it as a plain worker secret (`secret_text`); they never create or
  reference the account-level `TOM_SECRETS` Secrets Store secret. The preview
  bundle must contain throwaway values (its own `BETTER_AUTH_SECRET` and
  `INTERNAL_API_TOKEN`, a preview admin allowlist, preview OAuth apps) and must
  not contain the production `DATABASE_URL`, `GITHUB_TOKEN`, `CONTROL_TOKEN`,
  or cache tokens.
- The preview, Storybook preview and nightly sweep jobs use
  `CLOUDFLARE_PREVIEW_API_TOKEN`, not `CLOUDFLARE_API_TOKEN`, and run under
  `environment: preview`. Grant it the preview resources it needs (Workers,
  D1, R2, KV, Queues, Hyperdrive) and no Secrets Store permission.
- Deploy jobs only run for branches in this repository
  (`head.repo.full_name == github.repository`); fork PRs get no secrets.
- Preview stages bind no Hyperdrive, so guestbook routes fail there. Use a
  preview database if that surface needs a working preview.
- Keep the production deploy credentials (`CLOUDFLARE_API_TOKEN`, the
  production `INFISICAL_*` values and `AXIOM_TOKEN`) on the protected
  `production` environment and remove repository-level copies. Staging keeps
  its own `CLOUDFLARE_API_TOKEN` and Infisical credentials on the `staging`
  environment because the push-to-`dev` deploy runs there; staging is trusted
  to write the account bundle, production's credentials are not exposed to it.

## Retired hosts

`preview.tom.so` is **not** a preview host, despite the name. It is served
by `wwwtom-preview`, a Worker last deployed on 2025-09-07 that nothing in
this repo declares any more — the `preview` stack only posts the PR
comment, so no stack owns that Worker or its custom domain. Current
previews live on `pr-<n>-web.tom.so` / `pr-<n>-web.sophie.st`.

It answers 200 for every path, so `/.env`, `/.git/config` and
`/.ssh/id_rsa` all read as hits to a scanner. Retiring it means detaching
the custom domain (`preview.tom.so`, domain id
`b1aff2f4298e7e9e19bac418c5c962d17781f5f1`) and deleting the Worker; that
needs a token with Workers Scripts: Edit, which `wrangler login` does not
grant. Until then `edge.run.ts` answers every request to this host with the
default 403 block page, so the stale origin stops reading as a find.

`payload.tom.so` is a Vercel-hosted Payload CMS deployed from
`et0and/tom-cms-payload`, not a Worker in this repo. It is retired: tom.so
content comes from are.na. It still answers `/admin` with 200, so a scanner
reads its admin login as a find. Retiring it means deleting the Vercel
project and its `payload.tom.so` domain and removing the Cloudflare DNS
record; that needs Vercel access and a token with `DNS: Edit`, neither of
which the local `wrangler login` grants. Until then, `edge.run.ts` answers
every request to the host with the default 403 block page.
