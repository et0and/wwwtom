import { tenantFromValue } from "./config";
import { getRequestEnv } from "./worker";

type ElysiaContext = {
  readonly request: Request;
};

type NotFoundFactory = () => Error;

const currentTenant = (request: Request) => tenantFromValue(getRequestEnv(request).TENANT);

export const requireTenant =
  (tenant: "tom" | "sophie", notFound: NotFoundFactory) =>
  ({ request }: ElysiaContext): void => {
    const current = currentTenant(request);
    if (current !== undefined && current !== tenant) throw notFound();
  };

export const requireTomTenant = (notFound: NotFoundFactory) => requireTenant("tom", notFound);

export const requireSophieTenant = (notFound: NotFoundFactory) => requireTenant("sophie", notFound);

export const requireArenaTenant =
  (notFound: NotFoundFactory) =>
  ({ request }: ElysiaContext): void => {
    if (currentTenant(request) === "sophie") throw notFound();
  };
