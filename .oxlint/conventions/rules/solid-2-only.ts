import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

/**
 * Solid 2.0 removed the 1.x API surface wholesale. An import that still
 * resolves is the only way these names survive a typecheck (they are absent
 * from `solid-js@2`), so banning them at the import and JSX site is total.
 */
const removedImports = new Set([
  "batch",
  "createComputed",
  "createResource",
  "ErrorBoundary",
  "Index",
  "mergeProps",
  "on",
  "onMount",
  "produce",
  "splitProps",
  "Suspense",
  "startTransition",
]);

const removedJsx = new Set(["ErrorBoundary", "Index", "Suspense"]);

/** `produce` lives in the store entrypoint, the rest in the main one. */
const solidSources = new Set(["solid-js", "solid-js/store"]);

export const solid2Only = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow Solid 1.x APIs removed in Solid 2.0.",
    },
    messages: {
      removedImport:
        "`{{name}}` does not exist in Solid 2.0. Use `onSettled`, `merge`, `omit`, `<For>`, `<Loading>`, `<Errored>` or `untrack` instead.",
      removedJsx:
        "`<{{name}}>` does not exist in Solid 2.0. Use `<Loading>` or `<Errored>` instead.",
      classList:
        "`classList` does not exist in Solid 2.0. Build the class string in a template literal.",
    },
  },
  create(context) {
    return {
      ImportDeclaration(node: ESTree.ImportDeclaration) {
        if (!solidSources.has(node.source.value)) return;

        for (const specifier of node.specifiers) {
          if (
            specifier.type === "ImportSpecifier" &&
            specifier.imported.type === "Identifier" &&
            removedImports.has(specifier.imported.name)
          ) {
            context.report({
              node: specifier,
              messageId: "removedImport",
              data: { name: specifier.imported.name },
            });
          }
        }
      },
      JSXOpeningElement(node: ESTree.JSXOpeningElement) {
        if (node.name.type !== "JSXIdentifier" || !removedJsx.has(node.name.name)) {
          return;
        }

        context.report({
          node,
          messageId: "removedJsx",
          data: { name: node.name.name },
        });
      },
      JSXAttribute(node: ESTree.JSXAttribute) {
        if (node.name.type === "JSXIdentifier" && node.name.name === "classList") {
          context.report({ node, messageId: "classList" });
        }
      },
    };
  },
});
