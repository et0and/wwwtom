import { Context, Layer } from "effect";
import type { CloudflareEnv, CmsD1Binding } from "./config";

/**
 * Binding port for the archive D1 database (document metadata). Same
 * contract as `CmsD1BindingPort`: depend on the tag, provide a fake in
 * tests, and fall back to `Layer.empty` when the host has no binding.
 */
export class ArchiveD1BindingPort extends Context.Service<ArchiveD1BindingPort, CmsD1Binding>()(
  "@tom/utils/ArchiveD1BindingPort",
) {
  static readonly layer = (raw: CloudflareEnv) =>
    raw.ARCHIVE_D1 ? Layer.succeed(ArchiveD1BindingPort, raw.ARCHIVE_D1) : Layer.empty;
}
