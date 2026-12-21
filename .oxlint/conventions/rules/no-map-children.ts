import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const stringTerminators = new Set(["join", "toLocaleString", "toString"]);

const chainHasMap = (node: ESTree.Node): boolean => {
  switch (node.type) {
    case "CallExpression": {
      const callee = node.callee;

      if (callee.type !== "MemberExpression" || callee.property.type !== "Identifier") {
        return false;
      }

      if (stringTerminators.has(callee.property.name)) return false;
      if (callee.property.name === "map") return true;

      return chainHasMap(callee.object);
    }
    case "MemberExpression":
      return chainHasMap(node.object);
    case "ChainExpression":
    case "ParenthesizedExpression":
    case "TSAsExpression":
    case "TSNonNullExpression":
    case "TSSatisfiesExpression":
    case "TSTypeAssertion":
    case "TSInstantiationExpression":
      return chainHasMap(node.expression);
    default:
      return false;
  }
};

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
      return chainHasMap(node);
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
