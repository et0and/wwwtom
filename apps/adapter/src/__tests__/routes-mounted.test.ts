import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { app } from "../index";

const SRC = new URL("..", import.meta.url).pathname;
const ROUTE_PATTERN =
  /new Elysia\([^)]*\)\s*\.(get|post|put|patch|delete|all)\(\s*["'`]([^"'`]+)["'`]/g;

const routeFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "__tests__" || entry.name === "test" || entry.name === "node_modules") {
      return [];
    }
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return routeFiles(path);
    if (!entry.name.endsWith(".ts") || entry.name === "index.ts") return [];
    return [path];
  });

describe("route registry", () => {
  it("mounts every route module under the verb it declares", () => {
    const registered = new Set(
      app.routes.map((route) => `${route.method.toUpperCase()} ${route.path}`),
    );
    const missing: string[] = [];

    for (const file of routeFiles(SRC)) {
      const source = readFileSync(file, "utf8");
      if (!source.includes("new Elysia(")) continue;

      for (const match of source.matchAll(ROUTE_PATTERN)) {
        const method = match[1]?.toUpperCase();
        const path = match[2];
        if (method === undefined || path === undefined) continue;
        if (!registered.has(`${method} ${path}`)) {
          missing.push(`${file.slice(SRC.length)} -> ${method} ${path}`);
        }
      }
    }

    expect(missing, "route modules missing from the app").toEqual([]);
  });
});
