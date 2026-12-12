import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

/**
 * Request-handling code logs through `Effect.log*` so every line carries the
 * request context and lands in Workers Logs. CLI entrypoints (`packages/db`
 * migrations, the simulator, build scripts) write to stdout on purpose.
 */
const loggedSurfaces = [
  /\/apps\/(?:api|adapter|editor|sophie|web|yufu)\/src\//u,
  /\/packages\/(?:arena|constants|icons|schemas|types|ui|utils)\/src\//u,
];

const excluded = [
  /\/(?:__tests__|test)\//u,
  /\.test\.[cm]?[jt]sx?$/u,
  /\/scripts\//u,
  /\/storybook\//u,
];

const normalize = (value: string) => value.split("\\").join("/");

export const noConsole = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow `console.*` in request-handling code; use `Effect.log*`.",
    },
    messages: {
      console:
        "Do not call `console.{{method}}` in app code. Use `Effect.logInfo`/`Effect.logError` so the line carries the request context.",
    },
  },
  create(context) {
    return {
      CallExpression(node: ESTree.CallExpression) {
        const filename = normalize(context.physicalFilename);

        if (!loggedSurfaces.some((pattern) => pattern.test(filename))) return;
        if (excluded.some((pattern) => pattern.test(filename))) return;

        const callee = node.callee;

        if (
          callee.type !== "MemberExpression" ||
          callee.computed ||
          callee.object.type !== "Identifier" ||
          callee.object.name !== "console" ||
          callee.property.type !== "Identifier"
        ) {
          return;
        }

        context.report({
          node,
          messageId: "console",
          data: { method: callee.property.name },
        });
      },
    };
  },
});
