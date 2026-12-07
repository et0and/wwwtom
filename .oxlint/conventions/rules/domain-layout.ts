import { existsSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const mechanismDirectories = new Set(["config", "integrations", "routes", "services"]);

/** Backend apps, the only places the domain layout applies. */
const backendRoot = /\/apps\/(?:adapter|api|simulator)\/src\//u;

/** Packages whose `src/routes` is mandated by the framework, not chosen. */
const frameworkRouteOwners = new Set(["sophie", "web"]);

const normalize = (value: string) => value.split("\\").join("/");

/**
 * Walk up to the owning package so the rule sees package-relative segments.
 * An absolute checkout path can itself contain `services` or `config`.
 */
const packageRoot = (filename: string) => {
  let current = dirname(filename);

  while (!existsSync(join(current, "package.json"))) {
    const parent = dirname(current);

    if (parent === current) return current;

    current = parent;
  }

  return current;
};

/**
 * Backend domains live at `src/{domain}`, named for the area they serve, not
 * the mechanism they use. Only the framework route directories may use
 * `routes`.
 */
export const domainLayout = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Keep backend domains in `src/{domain}`; ban mechanism directories.",
    },
    messages: {
      mechanism:
        "Do not add a `{{directory}}/` directory. Put the module in `src/{domain}/`, named for the area it serves.",
    },
  },
  create(context) {
    return {
      Program(node: ESTree.Program) {
        const filename = normalize(context.physicalFilename);

        if (!backendRoot.test(filename)) return;

        const root = normalize(packageRoot(filename));
        const parts = normalize(relative(root, filename)).split("/");

        for (const [index, part] of parts.entries()) {
          if (!mechanismDirectories.has(part)) continue;

          const isFrameworkRoutes =
            part === "routes" &&
            index === 1 &&
            parts[0] === "src" &&
            frameworkRouteOwners.has(basename(root));

          if (isFrameworkRoutes) continue;

          context.report({
            node,
            messageId: "mechanism",
            data: { directory: part },
          });

          return;
        }
      },
    };
  },
});
