import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const mechanismDirectories = new Set(["config", "integrations", "routes", "services"]);

/** Framework-mandated route directories, and the only places "routes" is legal. */
const frameworkRouteDirectories = new Set(["apps/web/src/routes", "apps/sophie/src/routes"]);

const normalize = (value: string) => value.split("\\").join("/");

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
        const inFrameworkRoutes = [...frameworkRouteDirectories].some((directory) =>
          filename.includes(`/${directory}/`),
        );

        const parts = filename.split("/");

        for (const part of parts) {
          if (!mechanismDirectories.has(part)) continue;

          if (part === "routes" && inFrameworkRoutes) continue;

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
