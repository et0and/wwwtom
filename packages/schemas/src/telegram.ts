import { Schema } from "effect";

const AlertLinkSchema = Schema.Struct({
  text: Schema.String,
  url: Schema.String,
});

export type AlertLink = Schema.Schema.Type<typeof AlertLinkSchema>;

const ErrorAlertDetailsSchema = Schema.Struct({
  service: Schema.optional(Schema.String),
  stage: Schema.optional(Schema.String),
  status: Schema.optional(Schema.Finite),
  method: Schema.optional(Schema.String),
  path: Schema.optional(Schema.String),
  requestId: Schema.optional(Schema.String),
  sessionId: Schema.optional(Schema.String),
  userId: Schema.optional(Schema.String),
  links: Schema.optional(Schema.Array(AlertLinkSchema)),
});

export type ErrorAlertDetails = Schema.Schema.Type<typeof ErrorAlertDetailsSchema>;

export const MAX_ALERT_LENGTH = 3900;

export const MAX_STACK_LENGTH = 1200;

const TelegramSendResponseSchema = Schema.Struct({
  ok: Schema.Literal(true),
});

export const telegramSendResponseSchema = TelegramSendResponseSchema;
