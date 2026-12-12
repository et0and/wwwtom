import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const uiRoot = /\/packages\/ui\/src\//u;
const testPath = /\/(?:__tests__|test)\//u;

const normalize = (value: string) => value.split("\\").join("/");

/**
 * TomUI components take `style?: StyleXStyles`. A `class` prop is the old
 * escape hatch: it bypasses the style cascade and resolves to nothing.
 */
export const noClassProp = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow a `class` prop on TomUI components; use `style`.",
    },
    messages: {
      classProp: "TomUI components take `style?: StyleXStyles`, not `class`.",
    },
  },
  create(context) {
    return {
      TSPropertySignature(node: ESTree.TSPropertySignature) {
        const filename = normalize(context.physicalFilename);

        if (!uiRoot.test(filename) || testPath.test(filename)) return;
        if (node.key.type !== "Identifier" || node.key.name !== "class") return;

        context.report({ node, messageId: "classProp" });
      },
    };
  },
});
