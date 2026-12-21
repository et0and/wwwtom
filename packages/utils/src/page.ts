import { Option, Schema } from "effect";
import { PageNumberSchema } from "@tom/schemas/cms";

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- boundary decodes via Schema.decodeUnknownOption
export const parsePageNumber = (value: unknown): number =>
  Option.getOrElse(Schema.decodeUnknownOption(PageNumberSchema)(value), () => 1);
