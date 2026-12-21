import { Effect } from "effect";
import { describe, expect, it } from "vitest";
import { authenticateBearer } from "../auth.ts";

const requestWith = (authorization?: string): Request =>
  new Request(
    "https://rex.internal/",
    authorization === undefined ? undefined : { headers: { Authorization: authorization } },
  );

const compareFailed = (cause: unknown): Error => new Error("compare failed", { cause });

const isAuthorized = (request: Request, token: string) =>
  Effect.runPromise(authenticateBearer(request, token, compareFailed));

describe("authenticateBearer", () => {
  it("accepts a matching bearer token", async () => {
    const token = "a".repeat(32);
    await expect(isAuthorized(requestWith(`Bearer ${token}`), token)).resolves.toBe(true);
  });

  it("rejects a different token or a non-bearer scheme", async () => {
    const token = "a".repeat(32);
    await expect(isAuthorized(requestWith(`Bearer ${token}b`), token)).resolves.toBe(false);
    await expect(isAuthorized(requestWith("Basic abc"), token)).resolves.toBe(false);
    await expect(isAuthorized(requestWith(), token)).resolves.toBe(false);
  });

  it("refuses expected secrets shorter than 32 characters", async () => {
    await expect(isAuthorized(requestWith("Bearer short"), "short")).resolves.toBe(false);
  });
});
