import { Context, Layer } from "effect";
import type { CloudflareEnv, CmsR2Binding } from "./config";

export class CmsR2BindingPort extends Context.Service<CmsR2BindingPort, CmsR2Binding>()(
  "@tom/utils/CmsR2BindingPort",
) {
  static readonly layer = (raw: CloudflareEnv) =>
    raw.CMS_MEDIA ? Layer.succeed(CmsR2BindingPort, raw.CMS_MEDIA) : Layer.empty;
}
