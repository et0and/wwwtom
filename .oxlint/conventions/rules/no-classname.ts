import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

/** Solid reads `class`; `className` compiles to a stray React-style attribute. */
export const noClassName = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow the React-style `className` attribute; Solid uses `class`.",
    },
    messages: {
      classname: "Use `class`, not `className`.",
    },
  },
  create(context) {
    return {
      JSXAttribute(node: ESTree.JSXAttribute) {
        if (node.name.type === "JSXIdentifier" && node.name.name === "className") {
          context.report({ node, messageId: "classname" });
        }
      },
    };
  },
});
