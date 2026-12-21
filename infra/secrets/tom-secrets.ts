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

export const tomSecretBundle = Effect.gen(function* () {
  const settings = yield* infisicalSettings;
  return yield* SecretBundle("tom-secrets", tomSecretProps(settings));
});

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
