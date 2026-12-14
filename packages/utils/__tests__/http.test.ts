import { describe, expect, it, vi } from "vitest";
import { Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import { HttpStatus } from "@tom/constants/http";
import { HttpError } from "@tom/types/errors";
import {
  adapterErrorMessage,
  adapterRequest,
  errorMessage,
  runClientOrNull,
  workerCache,
} from "../src/http";

const problem = {
  type: "https://errors.tom.so/validation",
  status: HttpStatus.UnprocessableEntity,
  title: "Validation failed",
  detail: "slug is taken",
};

const messages = { failed: "Adapter failed", timedOut: "Adapter timed out" };

const neverResolves = () => new Promise<never>(() => {});

describe("adapterErrorMessage", () => {
  it("prefers the problem detail", () => {
    expect(adapterErrorMessage({ status: 422, value: problem }, "fallback")).toBe("slug is taken");
  });

  it("falls back to the problem title when detail is absent", () => {
    const withoutDetail = {
      type: problem.type,
      status: problem.status,
      title: problem.title,
    };
    expect(adapterErrorMessage({ status: 422, value: withoutDetail }, "fallback")).toBe(
      "Validation failed",
    );
  });

  it("falls back to the caller message when the value is not a problem detail", () => {
    expect(adapterErrorMessage({ status: 500, value: "<html>" }, "fallback")).toBe("fallback");
  });
});

describe("errorMessage", () => {
  it("reads the message of a thrown error", () => {
    expect(errorMessage(new Error("boom"))).toBe("boom");
  });

  it("uses the default fallback for a non-error cause", () => {
    expect(errorMessage("not an error")).toBe("Something went wrong");
  });

  it("uses the caller fallback for a non-error cause", () => {
    expect(errorMessage("not an error", "try again")).toBe("try again");
  });
});

describe("adapterRequest", () => {
  it("resolves with the response data", async () => {
    const result = adapterRequest(async () => ({ data: { slug: "hello" }, error: null }), messages);
    expect(await Effect.runPromise(result)).toEqual({ slug: "hello" });
  });

  it("carries the adapter problem status and detail in the HttpError", async () => {
    const result = adapterRequest(
      async () => ({ data: null, error: { status: 422, value: problem } }),
      messages,
    );
    const error = await Effect.runPromise(Effect.flip(result));
    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(HttpStatus.UnprocessableEntity);
    expect(error.message).toBe("slug is taken");
  });

  it("replaces a non-error adapter status with 500", async () => {
    const result = adapterRequest(
      async () => ({ data: null, error: { status: HttpStatus.Found, value: problem } }),
      messages,
    );
    expect((await Effect.runPromise(Effect.flip(result))).status).toBe(
      HttpStatus.InternalServerError,
    );
  });

  it("maps a thrown request to a 500", async () => {
    const result = adapterRequest(async () => {
      throw new Error("socket closed");
    }, messages);
    const error = await Effect.runPromise(Effect.flip(result));
    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(HttpStatus.InternalServerError);
    expect(error.message).toBe(messages.failed);
  });

  it("fails with a 504 when the adapter does not answer in time", async () => {
    const error = await Effect.runPromise(
      Effect.gen(function* () {
        const fiber = yield* Effect.forkChild(Effect.flip(adapterRequest(neverResolves, messages)));
        yield* TestClock.adjust("5 seconds");
        return yield* Fiber.join(fiber);
      }).pipe(Effect.provide(TestClock.layer())),
    );
    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(HttpStatus.GatewayTimeout);
    expect(error.message).toBe(messages.timedOut);
  });
});

describe("workerCache", () => {
  it("returns null when the platform has no caches", () => {
    expect(workerCache()).toBeNull();
  });

  it("returns the default cache when the platform exposes one", () => {
    const cache = { name: "default" };
    vi.stubGlobal("caches", { default: cache });
    try {
      expect(workerCache()).toBe(cache);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("runClientOrNull", () => {
  it("passes a value through", async () => {
    expect(await runClientOrNull(Effect.succeed({ slug: "hello" }))).toEqual({ slug: "hello" });
  });

  it("maps a 404 to null", async () => {
    const result = Effect.fail(new HttpError({ message: "missing", status: HttpStatus.NotFound }));
    expect(await runClientOrNull(result)).toBeNull();
  });

  it("keeps other failures as failures", async () => {
    const result = Effect.fail(
      new HttpError({ message: "boom", status: HttpStatus.InternalServerError }),
    );
    await expect(runClientOrNull(result)).rejects.toBeInstanceOf(HttpError);
  });
});
