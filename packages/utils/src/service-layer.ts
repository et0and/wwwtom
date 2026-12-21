import { Layer } from "effect";
import { makeAppConfigLayer } from "./config";
import type { AppConfig, CloudflareEnv } from "./config";

export const createServiceLayer = <S, E, R>(
  env: CloudflareEnv,
  service: Layer.Layer<S, E, R>,
): Layer.Layer<AppConfig | S, E, never> => {
  const configLayer = makeAppConfigLayer(env);
  return Layer.merge(configLayer, Layer.provide(service, configLayer)) as Layer.Layer<
    AppConfig | S,
    E,
    never
  >;
};
