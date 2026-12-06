import { Context, Layer } from "effect";
import type { CloudflareEnv, CmsR2Binding } from "./config";

/**
 * Binding port for the CMS media bucket. Same contract as
 * `CmsD1BindingPort`: depend on the tag, provide a fake in tests, and fall
 * back to `Layer.empty` when the host has no bucket binding.
 */
export class CmsR2BindingPort extends Context.Service<CmsR2BindingPort, CmsR2Binding>()(
  "@tom/utils/CmsR2BindingPort",
) {
  static readonly layer = (raw: CloudflareEnv) =>
    raw.CMS_MEDIA ? Layer.succeed(CmsR2BindingPort, raw.CMS_MEDIA) : Layer.empty;
}
