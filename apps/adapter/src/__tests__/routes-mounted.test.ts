import { describe, expect, it } from "vitest";
import { app } from "../index";

// Vite/Vitest supplies import.meta.glob. This Worker package has no Vite types,
// and adding @types/node just for this scan would put Node globals in app code.
// @ts-expect-error -- `glob` exists at runtime under Vitest.
const routeSources = import.meta.glob("../**/*.ts", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

// A route declaration either chains off the constructor or continues on a
// later line. Requiring a leading `/` keeps unrelated calls such as
// `request.headers.get("…")` out of the scan.
const ROUTE_PATTERNS = [
  /new Elysia\([^)]*\)\s*\.(get|post|put|patch|delete|all)\(\s*["'`](\/[^"'`]*)["'`]/g,
  /^\s*\.(get|post|put|patch|delete|all)\(\s*["'`](\/[^"'`]*)["'`]/gm,
];

const isRouteSource = (file: string): boolean =>
  !file.endsWith(".test.ts") && !file.includes("/test/") && !file.endsWith("index.ts");

describe("route registry", () => {
  it("mounts every route module under the verb it declares", () => {
    const registered = new Set(
      app.routes.map((route) => `${route.method.toUpperCase()} ${route.path}`),
    );
    // A set: a chain that starts on the constructor line is seen by both
    // patterns, and one path must not be reported twice.
    const missing = new Set<string>();

    for (const [file, source] of Object.entries(routeSources)) {
      if (!isRouteSource(file) || !source.includes("new Elysia(")) continue;

      for (const pattern of ROUTE_PATTERNS) {
        for (const match of source.matchAll(pattern)) {
          const method = match[1]?.toUpperCase();
          const path = match[2];
          if (method === undefined || path === undefined) continue;
          if (!registered.has(`${method} ${path}`)) {
            missing.add(`${file} -> ${method} ${path}`);
          }
        }
      }
    }

    expect([...missing], "route modules missing from the app").toEqual([]);
  });
});
