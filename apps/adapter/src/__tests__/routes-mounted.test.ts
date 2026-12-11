import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { app } from "../index";

const SRC = new URL("..", import.meta.url).pathname;
const ROUTE_PATH =
  /new Elysia\([^)]*\)\s*\.(?:get|post|put|patch|delete|all)\(\s*["'`]([^"'`]+)["'`]/;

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
  it("mounts every route module", () => {
    const registered = new Set(app.routes.map((route) => route.path));
    const missing: string[] = [];

    for (const file of routeFiles(SRC)) {
      const source = readFileSync(file, "utf8");
      if (!source.includes("new Elysia(")) continue;
      const match = source.match(ROUTE_PATH);
      if (match === null) continue;
      const path = match[1];
      if (path !== undefined && !registered.has(path)) {
        missing.push(`${file.slice(SRC.length)} -> ${path}`);
      }
    }

    expect(missing, "route modules missing from the app").toEqual([]);
  });
});
