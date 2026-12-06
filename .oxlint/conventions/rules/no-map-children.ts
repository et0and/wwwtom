import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

/**
 * A `.map()` in child position runs the whole array eagerly on every read and
 * loses `<For>`'s keyed reconciliation. In attribute position it is a plain
 * value conversion and stays allowed.
 */
const rendersMap = (node: ESTree.Node): boolean => {
  switch (node.type) {
    case "ChainExpression":
    case "ParenthesizedExpression":
    case "TSAsExpression":
    case "TSNonNullExpression":
    case "TSSatisfiesExpression":
    case "TSTypeAssertion":
    case "TSInstantiationExpression":
      return rendersMap(node.expression);
    case "LogicalExpression":
      return rendersMap(node.left) || rendersMap(node.right);
    case "ConditionalExpression":
      return rendersMap(node.consequent) || rendersMap(node.alternate);
    case "CallExpression":
      return (
        node.callee.type === "MemberExpression" &&
        node.callee.property.type === "Identifier" &&
        node.callee.property.name === "map"
      );
    default:
      return false;
  }
};

export const noMapChildren = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow `.map()` rendered as JSX children; use `<For>`.",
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

        if (rendersMap(node.expression)) {
          context.report({ node, messageId: "map" });
        }
      },
    };
  },
});
