import { Context, Effect, Layer, Redacted } from "effect";
import { AppConfig } from "@tom/utils/config";
import { ArenaClient, type ArenaApi } from "./client";

export interface ArenaServiceContract {
  /**
   * Get the Arena API client configured with the token from AppConfig
   */
  readonly client: ArenaApi;
  readonly publicClient: ArenaApi;
}

export class ArenaService extends Context.Service<ArenaService, ArenaServiceContract>()(
  "ArenaService",
  {
    make: Effect.gen(function* () {
      const config = yield* AppConfig;
      const token = config.arenaToken ? Redacted.value(config.arenaToken) : null;
      const baseUrl = config.arenaBaseUrl ?? "https://api.are.na";

      const client = new ArenaClient({ token, baseUrl });
      const publicClient = new ArenaClient({ token: null, baseUrl });

      return { client, publicClient };
    }),
  },
) {
  static readonly layer = Layer.effect(this, this.make);
  static readonly Default = this.layer;
}
