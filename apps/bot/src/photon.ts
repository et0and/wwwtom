import { Effect, Option, Schema } from "effect";
import { Headers, HttpBody, HttpClient } from "effect/http";
import type { BotEnv } from "./env.ts";

/**
 * A queued turn. It is the only thing the webhook writes and the only thing the
 * queue stores, so a retried webhook and a retried alarm converge on it.
 */
export const Turn = Schema.Struct({
  eventId: Schema.String, // webhook-id, stable across Photon retries
  messageId: Schema.String, // pho_msg_*, the reply parent and the send idempotency key
  spaceId: Schema.String, // the Durable Object name
  senderId: Schema.String, // receivedBy.id, the agent user that replies
  text: Schema.String,
  receivedAt: Schema.Finite,
});

export type Turn = Schema.Schema.Type<typeof Turn>;

/**
 * Photon's webhook message. `content.type` is a literal so a reaction, typing
 * indicator or read receipt fails the decode instead of reaching the model.
 */
const PhotonMessage = Schema.Struct({
  id: Schema.String,
  platform: Schema.String,
  status: Schema.String,
  content: Schema.Struct({
    type: Schema.Literal("text"),
    format: Schema.String,
    text: Schema.String,
  }),
  sentBy: Schema.Struct({ id: Schema.String, kind: Schema.String }),
  receivedBy: Schema.Struct({ id: Schema.String, kind: Schema.String }),
  space: Schema.Struct({ id: Schema.String, kind: Schema.String }),
});

const PhotonWebhook = Schema.Struct({
  type: Schema.Literal("message.received"),
  data: Schema.Struct({ object: PhotonMessage }),
});

const decodeWebhook = Schema.decodeUnknownOption(Schema.fromJsonString(PhotonWebhook));

/**
 * The turn a webhook asks for, or `undefined` when it asks for nothing. Photon
 * sends agent-authored messages, reactions and receipts through the same
 * endpoint, so only a human's text becomes a turn.
 */
export const toTurn = (eventId: string, body: string): Turn | undefined => {
  const webhook = decodeWebhook(body);
  if (Option.isNone(webhook)) return undefined;

  const message = webhook.value.data.object;
  if (message.sentBy.kind !== "human") return undefined;

  return {
    eventId,
    messageId: message.id,
    spaceId: message.space.id,
    senderId: message.receivedBy.id,
    text: message.content.text,
    receivedAt: Date.now(),
  };
};

export class PhotonSendError extends Schema.TaggedError<PhotonSendError>()("PhotonSendError", {
  message: Schema.String,
  cause: Schema.optional(Schema.Defect()),
}) {}

type PhotonCredentials = Pick<BotEnv, "PHOTON_API_KEY" | "PHOTON_PROJECT_ID">;

/** Sends the answer as the agent user, idempotent per inbound message. */
export const replyTo = (
  credentials: PhotonCredentials,
  turn: Turn,
  text: string,
): Effect.Effect<void, PhotonSendError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const response = yield* client
      .post(`https://api.photon.codes/v1/projects/${credentials.PHOTON_PROJECT_ID}/messages`, {
        headers: Headers.fromInput({
          Authorization: `Bearer ${credentials.PHOTON_API_KEY}`,
          "idempotency-key": `reply-${turn.messageId}`,
        }),
        body: HttpBody.jsonUnsafe({
          spaceId: turn.spaceId,
          senderId: turn.senderId,
          parentMessageId: turn.messageId,
          content: { type: "text", format: "plain", text },
        }),
      })
      .pipe(
        Effect.mapError(
          (cause) => new PhotonSendError({ message: "Photon send request failed", cause }),
        ),
      );

    if (response.status < 200 || response.status >= 300) {
      return yield* new PhotonSendError({
        message: `Photon send failed with status ${response.status}`,
      });
    }
  });
