import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const uiRoot = /\/packages\/ui\/src\//u;

const normalize = (value: string) => value.split("\\").join("/");

/**
 * Solid reads `class`; `stylex.props()` emits `className`. The two are not
 * interchangeable, so TomUI must always call `stylex.attrs()`.
 */
export const styleXAttrs = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow `stylex.props()`; Solid components use `stylex.attrs()`.",
    },
    messages: {
      props: "Use `stylex.attrs()`. `stylex.props()` emits `className`, which Solid ignores.",
    },
  },
  create(context) {
    return {
      CallExpression(node: ESTree.CallExpression) {
        if (!uiRoot.test(normalize(context.physicalFilename))) return;

        const callee = node.callee;

        if (
          callee.type !== "MemberExpression" ||
          callee.computed ||
          callee.object.type !== "Identifier" ||
          callee.object.name !== "stylex" ||
          callee.property.type !== "Identifier" ||
          callee.property.name !== "props"
        ) {
          return;
        }

        context.report({ node, messageId: "props" });
      },
    };
  },
});
