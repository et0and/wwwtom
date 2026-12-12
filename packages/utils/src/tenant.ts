import { tenantFromValue } from "./config";
import { getRequestEnv } from "./worker";

type ElysiaContext = {
  readonly request: Request;
};

type NotFoundFactory = () => Error;

const currentTenant = (request: Request) => tenantFromValue(getRequestEnv(request).TENANT);

/**
 * Route gate for a tenant-specific surface. Unset `TENANT` keeps the legacy
 * shared app (local dev, tests); a named tenant sees only its own routes.
 */
export const requireTenant =
  (tenant: "tom" | "sophie", notFound: NotFoundFactory) =>
  ({ request }: ElysiaContext): void => {
    const current = currentTenant(request);
    if (current !== undefined && current !== tenant) throw notFound();
  };

export const requireTomTenant = (notFound: NotFoundFactory) => requireTenant("tom", notFound);

export const requireSophieTenant = (notFound: NotFoundFactory) => requireTenant("sophie", notFound);

/**
 * are.na-backed content is Tom-only. Sophie keeps its D1 CMS, and local dev
 * and tests run without `TENANT`. Mount this on the integration boundary, not
 * inside each route, so a new route cannot forget it.
 */
export const requireArenaTenant =
  (notFound: NotFoundFactory) =>
  ({ request }: ElysiaContext): void => {
    if (currentTenant(request) === "sophie") throw notFound();
  };
