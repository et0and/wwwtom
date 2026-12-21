import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const routeVerbs = new Set([
  "create",
  "delete",
  "forward",
  "generate",
  "get",
  "handle",
  "initiate",
  "list",
  "logout",
  "patch",
  "post",
  "proxy",
  "purge",
  "put",
  "restore",
  "search",
  "send",
  "sign",
  "update",
]);

const routeOwners = new Set(["index", "operations", "shared"]);

const backendRoot = /\/apps\/(?:api|adapter)\/src\//u;
const testPath = /\/(?:__tests__|test)\//u;

const normalize = (value: string) => value.split("\\").join("/");

const verb = (name: string) => name.split("-")[0];

export const routeFileVerb = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Name Elysia route modules `verb-path.ts`.",
    },
    messages: {
      verb: "Name a route module `verb-path.ts` (`get-content-post.ts`), not `{{name}}.ts`.",
    },
  },
  create(context) {
    return {
      Program(node: ESTree.Program) {
        const filename = normalize(context.physicalFilename);

        if (!backendRoot.test(filename) || testPath.test(filename)) return;
        if (!context.sourceCode.text.includes("new Elysia(")) return;

        const base = filename.slice(filename.lastIndexOf("/") + 1).replace(/\.ts$/u, "");

        if (routeOwners.has(base)) return;
        if (routeVerbs.has(verb(base) ?? "")) return;

        context.report({ node, messageId: "verb", data: { name: base } });
      },
    };
  },
});
