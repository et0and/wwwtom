import { Context, Layer } from "effect";
import type { CloudflareEnv, CmsD1Binding } from "./config";

/**
 * Binding port for the CMS D1 database. Services depend on this tag instead
 * of reading `env.CMS_D1` directly, so tests can provide a fake and hosts
 * without the binding degrade gracefully via `Effect.serviceOption`.
 * Mirrors maple's binding-port pattern (packages/backend/src/platform/bindings.ts).
 */
export class CmsD1BindingPort extends Context.Service<CmsD1BindingPort, CmsD1Binding>()(
  "@tom/utils/CmsD1BindingPort",
) {
  static readonly layer = (raw: CloudflareEnv) =>
    raw.CMS_D1 ? Layer.succeed(CmsD1BindingPort, raw.CMS_D1) : Layer.empty;
}
