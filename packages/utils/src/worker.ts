import { Array, Effect, Inspectable, JsonPointer, Layer, Option, Schema } from "effect";
import { problemDetailsSchema, type ProblemDetails } from "@tom/schemas/error";
import { HttpStatus, isErrorStatus } from "@tom/constants/http";
import { PROBLEM_JSON_MEDIA_TYPE, ProblemType } from "@tom/constants/problem";
import { WorkerEnvMissingError } from "@tom/types/errors";
import { TelegramService } from "./telegram";
import type { AlertLink, ErrorAlertDetails } from "@tom/schemas/telegram";
import { withLogging } from "./logging";
import type { LogContext, OtelConfig } from "./logging";
import { makeAppConfigLayer } from "./config";
import { Env } from "./env";
import type { CloudflareEnv } from "./config";

export const runEffect = <A, E>(effect: Effect.Effect<A, E>, context: LogContext): Promise<A> =>
  Effect.runPromise(withLogging(effect, context));

export const logContextFromRequest = (request: Request, serviceName: string): LogContext => ({
  serviceName,
  ...getRequestContext(request),
});

const createTelegramLayer = (env: CloudflareEnv) => {
  const configLayer = makeAppConfigLayer({
    TELEGRAM_BOT_TOKEN: env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_CHAT_ID: env.TELEGRAM_CHAT_ID,
  });
  return Layer.provide(TelegramService.layer, configLayer);
};

export const sendErrorAlert = (
  env: CloudflareEnv,
  message: string,
  cause?: unknown,
  details?: ErrorAlertDetails,
) => {
  void Effect.runPromise(Env.make(env))
    .then((resolved) => {
      const layer = createTelegramLayer(resolved);
      const stage = details?.stage ?? resolved.TOM_STAGE;
      Effect.runFork(
        Effect.gen(function* () {
          const telegram = yield* TelegramService;
          yield* telegram.sendError(message, cause, {
            ...details,
            ...(stage && { stage }),
            links: [...(details?.links ?? []), ...dashboardLinks()],
          });
        }).pipe(Effect.provide(layer), Effect.ignore({ log: false })),
      );
    })
    .catch(() => undefined);
};

const AXIOM_ORG = "yufugumi-tchp";

export const dashboardLinks = (): readonly AlertLink[] => [
  { text: "Axiom logs", url: `https://app.axiom.co/${AXIOM_ORG}/query` },
  {
    text: "Cloudflare Workers",
    url: "https://dash.cloudflare.com/?to=/:account/workers-and-pages",
  },
];

export const errorDetailsFromRequest = (
  request: Request,
  options?: { service?: string; status?: number },
): ErrorAlertDetails => {
  const context = getRequestContext(request);
  return {
    ...(options?.service && { service: options.service }),
    ...(options?.status !== undefined && { status: options.status }),
    method: request.method,
    path: new URL(request.url).pathname,
    ...(context.requestId && { requestId: context.requestId }),
    ...(context.sessionId && { sessionId: context.sessionId }),
    ...(context.userId && { userId: context.userId }),
  };
};

export type RequestWithEnv = Request & { env: CloudflareEnv };

export const attachRequestEnv = (request: Request, env: CloudflareEnv): RequestWithEnv => {
  (request as RequestWithEnv).env = env;
  return request as RequestWithEnv;
};

export const getRequestEnv = (request: Request): CloudflareEnv => {
  const env = (request as RequestWithEnv).env;
  if (!env) {
    throw new WorkerEnvMissingError({ message: "Worker env not attached to request" });
  }
  return env;
};

export type RequestContext = {
  readonly requestId?: string;
  readonly sessionId?: string;
  readonly userId?: string;
  readonly method?: string;
  readonly path?: string;
  readonly url?: string;
  readonly logLevel?: "Debug" | "Info";
  readonly otel?: OtelConfig;
};

type RequestWithContext = Request & { requestContext?: RequestContext };

export const attachRequestContext = (request: Request, context: RequestContext): Request => {
  (request as RequestWithContext).requestContext = {
    method: request.method,
    path: new URL(request.url).pathname,
    url: request.url,
    ...context,
  };
  return request;
};

export const getRequestContext = (request: Request): RequestContext =>
  (request as RequestWithContext).requestContext ?? {};

export const logApiFailure = (message: string, status: number, cause?: unknown) =>
  status >= HttpStatus.BadRequest && status < HttpStatus.InternalServerError
    ? Effect.logWarning(message, cause === undefined ? { status } : { status, cause })
    : Effect.logError(message, cause === undefined ? { status } : { status, cause });

export const toProblemResponse = (
  status: number,
  title: string,
  options: ProblemDetailsOptions = {},
): Response => {
  const errorStatus = isErrorStatus(status) ? status : HttpStatus.InternalServerError;
  return new Response(
    JSON.stringify(
      Schema.encodeSync(problemDetailsSchema)({
        type: options.type ?? ProblemType.AboutBlank,
        status: errorStatus,
        title,
        ...(options.detail !== undefined && { detail: options.detail }),
        ...(options.instance !== undefined && { instance: options.instance }),
        ...(options.errors !== undefined && { errors: options.errors }),
      }),
    ),
    {
      status: errorStatus,
      headers: { "Content-Type": PROBLEM_JSON_MEDIA_TYPE },
    },
  );
};

const problemTypes = new Map<number, ProblemType>([
  [HttpStatus.BadRequest, ProblemType.Validation],
  [HttpStatus.Unauthorized, ProblemType.Unauthorized],
  [HttpStatus.Forbidden, ProblemType.Forbidden],
  [HttpStatus.NotFound, ProblemType.NotFound],
  [HttpStatus.Conflict, ProblemType.Conflict],
]);

export const problemTypeForStatus = (status: number): ProblemType | undefined =>
  problemTypes.get(status);

const ValidationProblemsSchema = Schema.Struct({
  all: Schema.Array(Schema.Struct({ path: Schema.String, message: Schema.String })),
});

export const toValidationProblems = (
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- boundary decodes via Schema.decodeUnknownOption, no elysia import
  error: unknown,
): readonly { readonly detail: string; readonly pointer: string }[] | undefined => {
  const parsed = Schema.decodeUnknownOption(ValidationProblemsSchema)(error);
  if (Option.isNone(parsed) || Array.isReadonlyArrayEmpty(parsed.value.all)) return undefined;

  return parsed.value.all.map(({ path, message }) => ({
    detail: message,
    pointer: path === "root" ? "#" : JsonPointer.formatUriFragment(path.split(".")),
  }));
};

type ProblemDetailsOptions = {
  readonly [K in "type" | "detail" | "instance" | "errors"]?: ProblemDetails[K];
};

export const toErrorMessage = (cause: unknown): string => {
  if (cause === null || cause === undefined) return "unknown error";
  return cause instanceof Error ? cause.message : Inspectable.toStringUnknown(cause);
};
