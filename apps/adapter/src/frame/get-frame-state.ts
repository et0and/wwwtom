import { Elysia } from "elysia";
import { Effect } from "effect";
import { setNoStore } from "@tom/utils/cache";
import { logContextFromRequest } from "@tom/utils/worker";
import { runAdapter } from "../runtime";
import { readFrameEnv, requireAdminSession, requireDeviceToken } from "./shared";
import { readFrameState } from "./state";

export const getFrameStateRoute = new Elysia().get(
  "/frame/state",
  async ({ request, set }) => {
    const state = await runAdapter(
      Effect.gen(function* () {
        const env = yield* readFrameEnv(request);
        const authorization = request.headers.get("authorization");
        if (authorization !== null && authorization.startsWith("Bearer ")) {
          yield* requireDeviceToken(request, env);
        } else {
          yield* requireAdminSession(request, env);
        }
        return yield* readFrameState(env);
      }),
      (error) => error,
      logContextFromRequest(request, "tom-adapter"),
    );
    setNoStore(set);
    return state;
  },
  {
    detail: {
      description: "Read the desk frame's mode state (device token or admin session)",
      tags: ["frame"],
    },
  },
);
