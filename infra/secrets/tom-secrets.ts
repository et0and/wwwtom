import { Effect, Layer, Redacted, Schema } from "effect";
import { Digest } from "effect/crypto";
import { FetchHttpClient } from "effect/http";
import { TomSecretsSchema } from "@tom/schemas/secrets";
import { InfrastructureConfigError } from "@tom/types/errors";
import {
  fetchSecretBundle,
  infisicalSettings,
  SecretBundle,
  type InfisicalSettings,
  type SecretBundleProps,
} from "./infisical.ts";

const tomSecretProps = (settings: InfisicalSettings): SecretBundleProps => ({
  projectId: settings.projectId,
  environment: settings.environment,
  secretPath: settings.secretPath,
  siteUrl: settings.siteUrl,
});

/**
 * The account-level TOM_SECRETS bundle, read from Infisical at deploy time.
 *
 * The Cloudflare Secrets Store is one per account and shared by every stage,
 * so this bundle is NOT stage-scoped. Every non-preview stage writes it, so
 * `INFISICAL_ENVIRONMENT` must match across `production`, `staging` and `dev`.
 * The `preview` GitHub environment deliberately uses a different Infisical
 * environment: `pr-*` stages bind that throwaway bundle as a worker secret
 * and never write (or read) the account-level secret.
 */
export const tomSecretBundle = Effect.gen(function* () {
  const settings = yield* infisicalSettings;
  return yield* SecretBundle("tom-secrets", tomSecretProps(settings));
});

/**
 * Parse the bundle JSON into the flat string record the deploy expects.
 * A malformed bundle fails closed instead of seeding partial secrets.
 */
export const parseTomSecrets = (
  json: Redacted.Redacted<string>,
): Effect.Effect<Record<string, string>, InfrastructureConfigError> =>
  Schema.decodeEffect(TomSecretsSchema)(Redacted.value(json)).pipe(
    Effect.mapError(
      (cause) =>
        new InfrastructureConfigError({
          variable: "TOM_SECRETS",
          message: "The Infisical TOM_SECRETS bundle must be a JSON object of string values",
          cause,
        }),
    ),
  );

/**
 * Read and parse the bundle during stack planning, for deploy-time props that
 * cannot wait for a resource Output (worker env splits, Hyperdrive origin).
 * This is a direct read, not the resource, so it resolves without Alchemy's
 * `RuntimeContext`. The resource still owns the Cloudflare-side lifecycle.
 */
export const resolveTomSecrets = Effect.gen(function* () {
  const settings = yield* infisicalSettings;
  return yield* fetchSecretBundle(settings, tomSecretProps(settings)).pipe(
    Effect.provide(Layer.mergeAll(FetchHttpClient.layer, Digest.layerWebCrypto)),
    Effect.flatMap((attributes) =>
      Effect.map(parseTomSecrets(attributes.json), (secrets) => ({
        json: attributes.json,
        secrets,
      })),
    ),
  );
});
