import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

/**
 * `createEffect(compute, effect)` takes two functions in Solid 2.0. The
 * one-argument 1.x form throws at runtime, so the arity is the contract.
 */
export const twoArgCreateEffect = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Require `createEffect` to take a compute and an effect function.",
    },
    messages: {
      arity:
        "`createEffect` takes two functions in Solid 2.0: `createEffect(() => source(), (value) => work(value))`.",
    },
  },
  create(context) {
    return {
      CallExpression(node: ESTree.CallExpression) {
        if (node.callee.type !== "Identifier" || node.callee.name !== "createEffect") {
          return;
        }

        if (node.arguments.length !== 2) {
          context.report({ node, messageId: "arity" });
        }
      },
    };
  },
});
