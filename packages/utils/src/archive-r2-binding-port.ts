import { Context, Layer } from "effect";
import type { CloudflareEnv, CmsR2Binding } from "./config";

/**
 * Binding port for the archive R2 bucket (document bytes). Same contract
 * as `CmsR2BindingPort`.
 */
export class ArchiveR2BindingPort extends Context.Service<ArchiveR2BindingPort, CmsR2Binding>()(
  "@tom/utils/ArchiveR2BindingPort",
) {
  static readonly layer = (raw: CloudflareEnv) =>
    raw.ARCHIVE_FILES ? Layer.succeed(ArchiveR2BindingPort, raw.ARCHIVE_FILES) : Layer.empty;
}
