import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

/**
 * A `.map()` in child position runs the whole array eagerly on every read and
 * loses `<For>`'s keyed reconciliation. In attribute position it is a plain
 * value conversion and stays allowed.
 */
export const noMapChildren = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow `.map()` directly as JSX children; use `<For>`.",
    },
    messages: {
      map: "Do not render with `.map()` in JSX. Use `<For each={items()}>` so reconciliation stays keyed.",
    },
  },
  create(context) {
    return {
      JSXExpressionContainer(node: ESTree.JSXExpressionContainer) {
        const parentType = node.parent.type;

        if (parentType !== "JSXElement" && parentType !== "JSXFragment") {
          return;
        }

        const expression = node.expression;

        if (
          expression.type === "CallExpression" &&
          expression.callee.type === "MemberExpression" &&
          expression.callee.property.type === "Identifier" &&
          expression.callee.property.name === "map"
        ) {
          context.report({ node, messageId: "map" });
        }
      },
    };
  },
});
