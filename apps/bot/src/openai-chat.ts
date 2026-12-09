import { AiError, LanguageModel, Prompt, Response, Tool } from "effect/ai";
import { Effect, Layer, Schema, Stream } from "effect";
import { Headers, HttpBody, HttpClient, HttpClientResponse } from "effect/http";
import type { BotEnv } from "./env.ts";

/**
 * A `LanguageModel` over the OpenAI chat-completions wire.
 *
 * Effect's own provider packages speak the Anthropic Messages API or the OpenAI
 * Responses API. OpenCode Go serves DeepSeek on chat completions only, so the
 * adapter lives here rather than in a dependency.
 */

const ChatCompletion = Schema.Struct({
  choices: Schema.Array(
    Schema.Struct({
      finish_reason: Schema.optional(Schema.NullOr(Schema.String)),
      message: Schema.Struct({
        content: Schema.optional(Schema.NullOr(Schema.String)),
        tool_calls: Schema.optional(
          Schema.NullOr(
            Schema.Array(
              Schema.Struct({
                id: Schema.String,
                function: Schema.Struct({
                  name: Schema.String,
                  arguments: Schema.String,
                }),
              }),
            ),
          ),
        ),
      }),
    }),
  ),
  usage: Schema.optional(
    Schema.NullOr(
      Schema.Struct({
        prompt_tokens: Schema.optional(Schema.Finite),
        completion_tokens: Schema.optional(Schema.Finite),
      }),
    ),
  ),
});

type ChatCompletion = Schema.Schema.Type<typeof ChatCompletion>;

const ChatRequestMessage = Schema.Union([
  Schema.Struct({ role: Schema.Literal("system"), content: Schema.String }),
  Schema.Struct({ role: Schema.Literal("user"), content: Schema.String }),
  Schema.Struct({
    role: Schema.Literal("assistant"),
    content: Schema.optional(Schema.String),
    tool_calls: Schema.optional(
      Schema.Array(
        Schema.Struct({
          id: Schema.String,
          type: Schema.Literal("function"),
          function: Schema.Struct({ name: Schema.String, arguments: Schema.String }),
        }),
      ),
    ),
  }),
  Schema.Struct({
    role: Schema.Literal("tool"),
    tool_call_id: Schema.String,
    content: Schema.String,
  }),
]);

type ChatRequestMessage = Schema.Schema.Type<typeof ChatRequestMessage>;

const textOf = (parts: ReadonlyArray<Prompt.UserMessagePart>): string =>
  parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n");

const toChatMessages = (prompt: Prompt.Prompt): ReadonlyArray<ChatRequestMessage> =>
  prompt.content.flatMap((message): ReadonlyArray<ChatRequestMessage> => {
    switch (message.role) {
      case "system":
        return [{ role: "system", content: message.content }];
      case "user":
        return [{ role: "user", content: textOf(message.content) }];
      case "assistant": {
        const text = message.content.flatMap((part) => (part.type === "text" ? [part.text] : []));
        const toolCalls = message.content.flatMap((part) =>
          part.type === "tool-call"
            ? [
                {
                  id: part.id,
                  type: "function" as const,
                  function: { name: part.name, arguments: JSON.stringify(part.params ?? {}) },
                },
              ]
            : [],
        );
        return [
          {
            role: "assistant",
            ...(text.length > 0 && { content: text.join("\n") }),
            ...(toolCalls.length > 0 && { tool_calls: toolCalls }),
          },
        ];
      }
      case "tool":
        return message.content.flatMap((part) =>
          part.type === "tool-result"
            ? [
                {
                  role: "tool" as const,
                  tool_call_id: part.id,
                  content: JSON.stringify(part.result ?? null),
                },
              ]
            : [],
        );
    }
  });

const toChatTools = (tools: ReadonlyArray<Tool.Any>) =>
  tools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      ...(tool.description !== undefined && { description: tool.description }),
      parameters: Tool.getJsonSchema(tool),
    },
  }));

const finishReason = (reason: string | null | undefined): Response.FinishReason => {
  switch (reason) {
    case "stop":
      return "stop";
    case "length":
      return "length";
    case "tool_calls":
      return "tool-calls";
    case "content_filter":
      return "content-filter";
    default:
      return "other";
  }
};

const toParts = (completion: ChatCompletion): Array<Response.PartEncoded> => {
  const choice = completion.choices[0];
  if (choice === undefined) return [];

  const parts: Array<Response.PartEncoded> = [];
  const text = choice.message.content;
  if (text !== undefined && text !== null && text.length > 0) {
    parts.push({ type: "text", text });
  }

  for (const call of choice.message.tool_calls ?? []) {
    const parsed = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown))(
      call.function.arguments,
    );
    parts.push({
      type: "tool-call",
      id: call.id,
      name: call.function.name,
      params: parsed._tag === "Some" ? parsed.value : {},
    });
  }

  parts.push({
    type: "finish",
    reason: finishReason(choice.finish_reason),
    usage: {
      inputTokens: { total: completion.usage?.prompt_tokens },
      outputTokens: { total: completion.usage?.completion_tokens },
    },
  });

  return parts;
};

/** `PartEncoded` to `StreamPartEncoded`: text becomes start/delta/end. */
const toStreamParts = (parts: Array<Response.PartEncoded>): Array<Response.StreamPartEncoded> =>
  parts.flatMap((part): Array<Response.StreamPartEncoded> => {
    switch (part.type) {
      case "text":
        return [
          { type: "text-start", id: "text" },
          { type: "text-delta", id: "text", delta: part.text },
          { type: "text-end", id: "text" },
        ];
      case "tool-call":
        return [{ type: "tool-call", id: part.id, name: part.name, params: part.params }];
      case "finish":
        return [{ type: "finish", reason: part.reason, usage: part.usage }];
      default:
        return [];
    }
  });

/** Wraps a reason in the `AiError` envelope every provider must fail with. */
const aiError = (method: string, description: string): AiError.AiError =>
  AiError.make({
    module: "OpenCodeGo",
    method,
    reason: new AiError.UnknownError({ description }),
  });

const request = (
  env: BotEnv,
  client: HttpClient.HttpClient,
  sessionId: string,
  options: LanguageModel.ProviderOptions,
) =>
  Effect.gen(function* () {
    const body = {
      model: env.AGENT_MODEL,
      messages: toChatMessages(options.prompt),
      ...(options.tools.length > 0 && { tools: toChatTools(options.tools) }),
    };

    const response = yield* client
      .post(`${env.AGENT_BASE_URL}/chat/completions`, {
        headers: Headers.fromInput({
          Authorization: `Bearer ${env.OPENCODE_GO_API_KEY}`,
          "Content-Type": "application/json",
          // OpenCode Go rejects a request without a stable session id: it uses
          // the value for routing and prompt caching, and answers 400
          // `MissingSessionID` when it is absent. The Durable Object id is one
          // stable value per conversation.
          "x-opencode-session": sessionId,
          // Go asks clients to identify themselves rather than look like a bare
          // SDK call.
          "User-Agent": "tom-bot/1.0",
        }),
        body: HttpBody.jsonUnsafe(body),
      })
      .pipe(
        Effect.mapError((cause) =>
          aiError("generateText", `Chat completion request failed: ${String(cause)}`),
        ),
      );

    if (response.status < 200 || response.status >= 300) {
      const detail = yield* response.text.pipe(Effect.orElseSucceed(() => ""));
      return yield* aiError(
        "generateText",
        `Chat completion failed with status ${response.status}: ${detail.slice(0, 500)}`,
      );
    }

    return yield* HttpClientResponse.schemaBodyJson(ChatCompletion)(response).pipe(
      Effect.mapError(() =>
        aiError("generateText", "Chat completion did not match the chat-completions schema"),
      ),
    );
  });

/**
 * A `LanguageModel` for one conversation. `sessionId` is what OpenCode Go uses
 * for routing and prompt caching, so it must be stable per chat.
 */
export const modelLayer = (
  env: BotEnv,
  sessionId: string,
): Layer.Layer<LanguageModel.LanguageModel, never, HttpClient.HttpClient> =>
  Layer.effect(
    LanguageModel.LanguageModel,
    Effect.gen(function* () {
      const client = yield* HttpClient.HttpClient;
      const generateText = (options: LanguageModel.ProviderOptions) =>
        request(env, client, sessionId, options).pipe(Effect.map(toParts));

      return yield* LanguageModel.make({
        generateText,
        streamText: (options) =>
          Stream.fromEffect(generateText(options)).pipe(
            Stream.flatMap((parts) => Stream.fromIterable(toStreamParts(parts))),
          ),
      });
    }),
  );
