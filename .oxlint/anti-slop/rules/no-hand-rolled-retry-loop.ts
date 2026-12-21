import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const PLAYWRIGHT_METHODS = new Set([
  "goto",
  "reload",
  "goBack",
  "goForward",
  "waitForURL",
  "waitForLoadState",
  "waitForSelector",
  "waitForResponse",
  "waitForRequest",
  "waitForEvent",
  "waitForFunction",
  "waitForTimeout",
  "click",
  "dblclick",
  "tripleclick",
  "fill",
  "clear",
  "type",
  "press",
  "check",
  "uncheck",
  "setChecked",
  "hover",
  "selectOption",
  "setInputFiles",
  "tap",
  "focus",
  "blur",
  "dragTo",
  "dispatchEvent",
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "head",
  "dispose",
]);

const GLOBAL_OBJECTS = new Set(["globalThis", "global", "window", "self"]);

const FUNCTION_TYPES = new Set([
  "ArrowFunctionExpression",
  "FunctionDeclaration",
  "FunctionExpression",
]);

function awaitedPlaywrightMethod(expression: ESTree.Expression): string | null {
  let current = expression;
  while (current.type === "ParenthesizedExpression") current = current.expression;
  if (current.type !== "CallExpression") return null;

  const callee = current.callee;
  if (callee.type !== "MemberExpression" || callee.computed) return null;
  if (callee.object.type === "Identifier" && GLOBAL_OBJECTS.has(callee.object.name)) return null;
  return callee.property.name;
}

function enclosingRetryLoop(node: ESTree.Node): ESTree.Node | null {
  let current = node.parent;
  while (current.type !== "Program") {
    if (FUNCTION_TYPES.has(current.type)) return null;
    if (current.type === "ForStatement" && current.test !== null) return current;
    if (current.type === "WhileStatement" || current.type === "DoWhileStatement") return current;
    current = current.parent;
  }
  return null;
}

export const noHandRolledRetryLoopRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow retry-shaped loops that await a Playwright call; use the runner's own retries and `expect(...).toPass()`.",
    },
    messages: {
      handRolledRetryLoop:
        "This loop re-issues a Playwright call until it passes. Playwright already retries through the runner's `retries`, `expect(...).toPass()` and `expect.poll`; a hand-rolled loop hides real failures and doubles the wait. Call the method directly, or assert with `expect.poll` when the value is genuinely transient.",
    },
  },
  create(context) {
    return {
      AwaitExpression(node) {
        const method = awaitedPlaywrightMethod(node.argument);
        if (method === null || !PLAYWRIGHT_METHODS.has(method)) return;
        if (enclosingRetryLoop(node) !== null) {
          context.report({ node, messageId: "handRolledRetryLoop" });
        }
      },
    };
  },
});