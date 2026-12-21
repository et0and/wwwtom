import { Context, Layer } from "effect";
import type { CloudflareEnv, CmsD1Binding } from "./config";

export class CmsD1BindingPort extends Context.Service<CmsD1BindingPort, CmsD1Binding>()(
  "@tom/utils/CmsD1BindingPort",
) {
  static readonly layer = (raw: CloudflareEnv) =>
    raw.CMS_D1 ? Layer.succeed(CmsD1BindingPort, raw.CMS_D1) : Layer.empty;
}
