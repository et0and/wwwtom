import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

/**
 * Effect models failure as a typed channel. A `try`/`catch` erases the error
 * type and bypasses the logging context. Browser DOM and parser boundaries
 * (`apps/web`, the vendored lint helpers) keep it.
 */
const effectSurfaces = [
  /\/apps\/(?:api|adapter)\/src\//u,
  /\/packages\/(?:arena|constants|db|icons|schemas|types|ui|utils)\/src\//u,
];

const excluded = [/\/(?:__tests__|test)\//u, /\.test\.[cm]?[jt]sx?$/u];

const normalize = (value: string) => value.split("\\").join("/");

export const noTryStatement = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow `try`/`catch` in Effect code; recover with `Effect.try` or `Effect.catch`.",
    },
    messages: {
      try: "Do not use `try`/`catch`. Use `Effect.try`, `Effect.tryPromise` or `Effect.catch` so the failure stays typed.",
    },
  },
  create(context) {
    return {
      TryStatement(node: ESTree.TryStatement) {
        const filename = normalize(context.physicalFilename);

        if (!effectSurfaces.some((pattern) => pattern.test(filename))) return;
        if (excluded.some((pattern) => pattern.test(filename))) return;

        context.report({ node, messageId: "try" });
      },
    };
  },
});
