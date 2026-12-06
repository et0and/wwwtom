import { Effect, Redacted, Schema } from "effect";
import { TomSecretsSchema } from "@tom/schemas/secrets";
import { InfrastructureConfigError } from "@tom/types/errors";
import { infisicalSettings, SecretBundle } from "./infisical.ts";

/**
 * The account-level TOM_SECRETS bundle, read from Infisical at deploy time.
 *
 * The Cloudflare Secrets Store is one per account and shared by every stage,
 * so this bundle is NOT stage-scoped. `INFISICAL_ENVIRONMENT` must therefore
 * hold the same value in every GitHub environment; a stage the repo can
 * deploy that points at another environment would overwrite the shared
 * bundle.
 */
export const tomSecretBundle = Effect.gen(function* () {
  const settings = yield* infisicalSettings;
  return yield* SecretBundle("tom-secrets", {
    projectId: settings.projectId,
    environment: settings.environment,
    secretPath: settings.secretPath,
    siteUrl: settings.siteUrl,
  });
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
 * Resolve the resource's `json` attribute and parse it. Alchemy attributes
 * are plan-time Outputs, so this is the one place that walks the Output
 * accessor before the value becomes a plain record.
 */
export const parseSecretBundle = (
  bundle: SecretBundle,
): Effect.Effect<Record<string, string>, InfrastructureConfigError> =>
  Effect.gen(function* () {
    const json = yield* bundle.json;
    return yield* parseTomSecrets(yield* json);
  });
