import { Schema } from "effect";

const messageFields = { message: Schema.String };

const messageCauseFields = {
  message: Schema.String,
  cause: Schema.optional(Schema.Defect()),
};

export class ImageError extends Schema.TaggedError<ImageError>()("ImageError", {
  status: Schema.Finite,
  message: Schema.String,
  cause: Schema.optional(Schema.Defect()),
}) {}

export class CmsError extends Schema.TaggedError<CmsError>()("CmsError", {
  message: Schema.String,
  status: Schema.Finite,
  operation: Schema.String,
  cause: Schema.optional(Schema.Defect()),
}) {}

export class ArchiveError extends Schema.TaggedError<ArchiveError>()("ArchiveError", {
  message: Schema.String,
  status: Schema.Finite,
  operation: Schema.String,
  cause: Schema.optional(Schema.Defect()),
}) {}

export class ArenaConfigError extends Schema.TaggedError<ArenaConfigError>()("ArenaConfigError", {
  message: Schema.String,
}) {}

export class SearchError extends Schema.TaggedError<SearchError>()("SearchError", messageFields) {}

export class HttpError extends Schema.TaggedError<HttpError>()("HttpError", {
  message: Schema.String,
  status: Schema.Finite,
  cause: Schema.optional(Schema.Defect()),
}) {}

export class DatabaseConnectionError extends Schema.TaggedError<DatabaseConnectionError>()(
  "DatabaseConnectionError",
  messageCauseFields,
) {}

export class StoredProcedureError extends Schema.TaggedError<StoredProcedureError>()(
  "StoredProcedureError",
  {
    procedure: Schema.String,
    message: Schema.String,
    cause: Schema.optional(Schema.Defect()),
  },
) {}

export class GuestbookValidationError extends Schema.TaggedError<GuestbookValidationError>()(
  "GuestbookValidationError",
  {
    message: Schema.String,
    field: Schema.optional(Schema.String),
    cause: Schema.optional(Schema.Defect()),
  },
) {}

/**
 * A guestbook identity that already signed. The unique constraint on
 * `guestbook_entries.fediverse_username` is the source of truth, so this is a
 * 409 rather than a 400: the request was well-formed, the state conflicts.
 */
export class GuestbookConflictError extends Schema.TaggedError<GuestbookConflictError>()(
  "GuestbookConflictError",
  messageFields,
) {}

export class OAuthSessionError extends Schema.TaggedError<OAuthSessionError>()(
  "OAuthSessionError",
  {
    message: Schema.String,
    sessionToken: Schema.optional(Schema.String),
    cause: Schema.optional(Schema.Defect()),
  },
) {}

export class MissingFieldError extends Schema.TaggedError<MissingFieldError>()(
  "MissingFieldError",
  {
    field: Schema.String,
  },
) {}

export class ProfanityError extends Schema.TaggedError<ProfanityError>()(
  "ProfanityError",
  messageFields,
) {}

export class AuthenticationError extends Schema.TaggedError<AuthenticationError>()(
  "AuthenticationError",
  messageFields,
) {}

export class NodeinfoError extends Schema.TaggedError<NodeinfoError>()(
  "NodeinfoError",
  messageCauseFields,
) {}

export class FontFetchError extends Schema.TaggedError<FontFetchError>()("FontFetchError", {
  message: Schema.String,
  cause: Schema.String,
}) {}

export class ValidationError extends Schema.TaggedError<ValidationError>()("ValidationError", {
  field: Schema.String,
  issue: Schema.String,
}) {}

export class ImageGenerationError extends Schema.TaggedError<ImageGenerationError>()(
  "ImageGenerationError",
  messageFields,
) {}

export class TelegramError extends Schema.TaggedError<TelegramError>()("TelegramError", {
  message: Schema.String,
  status: Schema.optional(Schema.Finite),
}) {}

export class InfrastructureConfigError extends Schema.TaggedError<InfrastructureConfigError>()(
  "InfrastructureConfigError",
  {
    variable: Schema.String,
    message: Schema.String,
    cause: Schema.optional(Schema.Defect()),
  },
) {}

export class SecretsError extends Schema.TaggedError<SecretsError>()(
  "SecretsError",
  messageCauseFields,
) {}

/** An Infisical API call returned a non-2xx status or failed in transport. */
export class InfisicalRequestError extends Schema.TaggedError<InfisicalRequestError>()(
  "InfisicalRequestError",
  {
    status: Schema.Finite,
    message: Schema.String,
    cause: Schema.optional(Schema.Defect()),
  },
) {}

export class WorkerEnvMissingError extends Schema.TaggedError<WorkerEnvMissingError>()(
  "WorkerEnvMissingError",
  messageFields,
) {}

export class RequestScopeMissingError extends Schema.TaggedError<RequestScopeMissingError>()(
  "RequestScopeMissingError",
  messageFields,
) {}

export class QueueError extends Schema.TaggedError<QueueError>()(
  "QueueError",
  messageCauseFields,
) {}

export class RunnerError extends Schema.TaggedError<RunnerError>()(
  "RunnerError",
  messageCauseFields,
) {}

export class RexError extends Schema.TaggedError<RexError, { readonly brand: unique symbol }>()(
  "RexError",
  messageCauseFields,
) {}

export class GitHubApiError extends Schema.TaggedError<GitHubApiError>()("GitHubApiError", {
  message: Schema.String,
  status: Schema.optional(Schema.Finite),
  cause: Schema.optional(Schema.Defect()),
}) {}

export class TurboCacheError extends Schema.TaggedError<TurboCacheError>()(
  "TurboCacheError",
  messageCauseFields,
) {}

export class WorkflowInvalidError extends Schema.TaggedError<WorkflowInvalidError>()(
  "WorkflowInvalidError",
  {
    path: Schema.String,
    message: Schema.String,
    cause: Schema.optional(Schema.Defect()),
  },
) {}

export class ShikiError extends Schema.TaggedError<ShikiError>()(
  "ShikiError",
  messageCauseFields,
) {}
