import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect, Option, Redacted, Schema } from "effect";
import { PortNumber } from "@tom/schemas/env";
import { InfrastructureConfigError } from "@tom/types/errors";
import { Stage } from "alchemy/Stage";
import { resolveTomSecrets } from "../secrets/tom-secrets.ts";

const DatabaseScheme = Schema.Literals(["postgres", "postgresql", "mysql"]);

const DEFAULT_PORTS = { postgres: 5432, postgresql: 5432, mysql: 3306 } as const;

export const parseDatabaseUrl = (
  url: string,
): Effect.Effect<Cloudflare.Hyperdrive.PublicOrigin, InfrastructureConfigError> =>
  Effect.try({
    try: () => {
      const parsed = new URL(url);
      const scheme = Schema.decodeUnknownSync(DatabaseScheme)(parsed.protocol.replace(":", ""));

      return {
        scheme,
        host: parsed.hostname,
        port: Option.getOrElse(
          Schema.decodeUnknownOption(PortNumber)(parsed.port),
          () => DEFAULT_PORTS[scheme],
        ),
        database: parsed.pathname.replace(/^\//, ""),
        user: decodeURIComponent(parsed.username),
        password: Redacted.make(decodeURIComponent(parsed.password)),
      } satisfies Cloudflare.Hyperdrive.PublicOrigin;
    },
    catch: (cause) =>
      new InfrastructureConfigError({
        variable: "DATABASE_URL",
        message: "DATABASE_URL must be a PostgreSQL or MySQL connection URL",
        cause,
      }),
  });

export const hyperdriveName = (stage: string): string =>
  stage === "production" ? "guestbook-hyperdrive" : `wwwtom-web-hyperdrive-${stage}`;

export const webHyperdrive = Effect.gen(function* () {
  const stage = yield* Stage;
  const secrets = (yield* resolveTomSecrets).secrets;
  const databaseUrl = secrets.DATABASE_URL;
  if (!databaseUrl) {
    return yield* new InfrastructureConfigError({
      variable: "DATABASE_URL",
      message: "The Infisical TOM_SECRETS bundle must include DATABASE_URL for Hyperdrive",
    });
  }

  return yield* Cloudflare.Hyperdrive.Connection("wwwtom-web-hyperdrive", {
    name: hyperdriveName(stage),
    origin: yield* parseDatabaseUrl(databaseUrl),
  });
});
