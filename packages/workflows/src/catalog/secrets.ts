import { ex } from "../expressions";
import type { Expression } from "../model";

/**
 * Repository, organisation, and app secrets referenced by workflows. The list
 * is closed on purpose: a misspelled name in a generated workflow would
 * otherwise fail only at run time.
 */
const secretNames = [
  "ARENA_TOKEN",
  "AXIOM_TOKEN",
  "CLOUDFLARE_API_TOKEN",
  "CLOUDFLARE_DEFAULT_ACCOUNT_ID",
  "CLOUDFLARE_PREVIEW_API_TOKEN",
  "CLOUDFLARE_PREVIEW_API_TOKEN",
  "GITHUB_TOKEN",
  "INFISICAL_CLIENT_ID",
  "INFISICAL_CLIENT_SECRET",
  "INFISICAL_ENVIRONMENT",
  "INFISICAL_IDENTITY_ID",
  "INFISICAL_OIDC_AUDIENCE",
  "INFISICAL_PROJECT_ID",
  "INFISICAL_SECRET_PATH",
  "INFISICAL_SITE_URL",
  "OPENCODE_API_KEY",
  "SOURCEHUT_SSH_KEY",
  "TURBO_CACHE_SIGNATURE_KEY",
  "TURBO_CACHE_TOKEN",
] as const;

type SecretName = (typeof secretNames)[number];

export const secret = (name: SecretName): Expression => ex(`secrets.${name}`);
