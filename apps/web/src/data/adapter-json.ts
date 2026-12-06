import { HttpStatus } from "@tom/constants/http";
import { HttpError } from "@tom/types/errors";
import { Option, Schema } from "effect";
import { getAdapterBaseUrl } from "./adapter";

const ProblemSchema = Schema.Struct({
  title: Schema.optional(Schema.String),
  detail: Schema.optional(Schema.String),
});

/** A credentialed request to the adapter, resolved through the same base URL
 * every other client call uses. */
export const request = (path: string, init?: RequestInit): Promise<Response> =>
  fetch(`${getAdapterBaseUrl()}${path}`, {
    credentials: "include",
    ...init,
  });

/** Map a failed response to the adapter's problem body, falling back to the
 * status when it carries none. */
export const problemFor = async (response: Response): Promise<HttpError> => {
  const body = await response.text();
  const json = Option.getOrNull(
    Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Json))(body),
  );
  const problem = Option.getOrNull(Schema.decodeUnknownOption(ProblemSchema)(json));
  return new HttpError({
    message: problem?.title ?? problem?.detail ?? `Request failed (${response.status})`,
    status: response.status,
  });
};

export const decodeOrThrow = <A, I, J>(schema: Schema.Codec<A, I>, json: J, message: string): A => {
  const decoded = Schema.decodeUnknownOption(schema)(json);
  if (Option.isNone(decoded)) {
    throw new HttpError({ message, status: HttpStatus.BadGateway });
  }
  return decoded.value;
};

export const fetchJson = async <A, I>(
  path: string,
  init: RequestInit | undefined,
  schema: Schema.Codec<A, I>,
  message: string,
): Promise<A> => {
  const response = await request(path, init);
  if (!response.ok) throw await problemFor(response);
  const json: unknown = await response.json();
  return decodeOrThrow(schema, json, message);
};

/** A call with no decoded body, such as signing out. */
export const fetchVoid = async (path: string, init?: RequestInit): Promise<void> => {
  const response = await request(path, init);
  if (!response.ok) throw await problemFor(response);
};
