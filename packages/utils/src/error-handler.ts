import { Effect } from "effect";
import type { ErrorHandler } from "elysia";
import { HttpStatus } from "@tom/constants/http";
import { ProblemType } from "@tom/constants/problem";
import {
  errorDetailsFromRequest,
  getRequestEnv,
  logApiFailure,
  problemTypeForStatus,
  sendErrorAlert,
  toProblemResponse,
  toValidationProblems,
} from "./worker";

export type DomainErrorMapping = {
  readonly status: number;
  readonly message: string;
  readonly alertOnServerError?: boolean;
  readonly alertMessage?: string;
  readonly genericOnServerError?: boolean;
};

export type ErrorHandlerOptions = {
  readonly service: string;
  /** Keep an existing alert label so runbook filters do not drift. */
  readonly unhandledAlertMessage?: string;
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- Elysia's error union is the boundary; callers narrow it.
  readonly classifyDomainError?: (error: unknown) => DomainErrorMapping | undefined;
};

type ErrorFailure = {
  readonly code: string | number;
  readonly error: unknown;
  readonly request: Request;
};

type ErrorResponder = (failure: ErrorFailure) => Response;

const isServerError = (status: number): boolean => status >= HttpStatus.InternalServerError;

const notFoundResponse = ({ request }: ErrorFailure): Response => {
  Effect.runFork(Effect.logWarning("Not found", { path: request.url }));

  return toProblemResponse(HttpStatus.NotFound, "Not found", {
    type: ProblemType.NotFound,
    instance: request.url,
  });
};

const parseResponse = ({ request }: ErrorFailure): Response => {
  Effect.runFork(Effect.logWarning("Malformed request body", { path: request.url }));

  return toProblemResponse(HttpStatus.BadRequest, "Malformed request body", {
    type: ProblemType.Validation,
    instance: request.url,
  });
};

const validationResponse = ({ error, request }: ErrorFailure): Response => {
  Effect.runFork(Effect.logWarning("Validation error", { path: request.url }));
  const errors = toValidationProblems(error);

  return toProblemResponse(HttpStatus.BadRequest, "Validation error", {
    type: ProblemType.Validation,
    instance: request.url,
    ...(errors && { errors }),
  });
};

const codeResponders = new Map<string | number, ErrorResponder>([
  ["NOT_FOUND", notFoundResponse],
  // Elysia reports an unreadable body parser failure as PARSE, not VALIDATION.
  ["PARSE", parseResponse],
  ["VALIDATION", validationResponse],
]);

const serverDomainResponse = (
  options: ErrorHandlerOptions,
  domain: DomainErrorMapping,
  failure: ErrorFailure,
): Response => {
  Effect.runFork(
    logApiFailure(`${options.service} request failed`, domain.status, {
      code: failure.code,
      cause: String(failure.error),
    }),
  );

  if (domain.alertOnServerError) {
    sendErrorAlert(
      getRequestEnv(failure.request),
      domain.alertMessage ?? `${options.service} request failed`,
      failure.error,
      errorDetailsFromRequest(failure.request, {
        service: options.service,
        status: domain.status,
      }),
    );
  }

  return toProblemResponse(
    domain.status,
    domain.genericOnServerError ? "Internal server error" : domain.message,
    { instance: failure.request.url },
  );
};

const clientDomainResponse = (
  options: ErrorHandlerOptions,
  domain: DomainErrorMapping,
  failure: ErrorFailure,
): Response => {
  Effect.runFork(
    logApiFailure(`${options.service} client error`, domain.status, {
      code: failure.code,
      path: new URL(failure.request.url).pathname,
    }),
  );
  const type = problemTypeForStatus(domain.status);

  return toProblemResponse(domain.status, domain.message, {
    ...(type && { type }),
    instance: failure.request.url,
  });
};

const domainResponse = (
  options: ErrorHandlerOptions,
  domain: DomainErrorMapping,
  failure: ErrorFailure,
): Response =>
  isServerError(domain.status)
    ? serverDomainResponse(options, domain, failure)
    : clientDomainResponse(options, domain, failure);

const internalResponse = (options: ErrorHandlerOptions, failure: ErrorFailure): Response => {
  Effect.runFork(
    logApiFailure(`${options.service} unhandled error`, HttpStatus.InternalServerError, {
      code: failure.code,
      cause: String(failure.error),
    }),
  );
  sendErrorAlert(
    getRequestEnv(failure.request),
    options.unhandledAlertMessage ?? `Unhandled ${options.service} error`,
    failure.error,
    errorDetailsFromRequest(failure.request, {
      service: options.service,
      status: HttpStatus.InternalServerError,
    }),
  );

  return toProblemResponse(HttpStatus.InternalServerError, "Internal server error");
};

/**
 * Shared `onError` for api and adapter: both apps use the same code branches
 * and supply only their own domain-error policy, so the two cannot drift.
 *
 * The returned handler destructures `code`, `error` and `request` in its
 * parameter list. Elysia's AOT sees that shape and skips body parsing; a
 * handler that receives the whole context makes Elysia parse every body,
 * which consumes the stream a proxy needs to forward.
 */
export const makeErrorHandler =
  (options: ErrorHandlerOptions): ErrorHandler =>
  ({ code, error, request }) => {
    const failure: ErrorFailure = { code, error, request };
    const domain = options.classifyDomainError?.(error);

    if (domain !== undefined) return domainResponse(options, domain, failure);

    const responder = codeResponders.get(code);

    return responder !== undefined ? responder(failure) : internalResponse(options, failure);
  };
