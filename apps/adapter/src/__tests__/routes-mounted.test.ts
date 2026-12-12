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

const ROUTE_PATTERN =
  /new Elysia\([^)]*\)\s*\.(get|post|put|patch|delete|all)\(\s*["'`]([^"'`]+)["'`]/g;

const isRouteSource = (file: string): boolean =>
  !file.endsWith(".test.ts") && !file.includes("/test/") && !file.endsWith("index.ts");

describe("route registry", () => {
  it("mounts every route module under the verb it declares", () => {
    const registered = new Set(
      app.routes.map((route) => `${route.method.toUpperCase()} ${route.path}`),
    );
    const missing: string[] = [];

    for (const [file, source] of Object.entries(routeSources)) {
      if (!isRouteSource(file) || !source.includes("new Elysia(")) continue;

      for (const match of source.matchAll(ROUTE_PATTERN)) {
        const method = match[1]?.toUpperCase();
        const path = match[2];
        if (method === undefined || path === undefined) continue;
        if (!registered.has(`${method} ${path}`)) {
          missing.push(`${file} -> ${method} ${path}`);
        }
      }
    }

    expect(missing, "route modules missing from the app").toEqual([]);
  });
});
