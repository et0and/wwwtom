import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const root = fileURLToPath(new URL("../../../../", import.meta.url));

const read = (path: string) => readFileSync(join(root, path), "utf8");

const json = (path: string) =>
  JSON.parse(read(path)) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
  };

const exists = (path: string) => {
  try {
    statSync(join(root, path));
    return true;
  } catch {
    return false;
  }
};

function walk(directory: string): string[] {
  if (!exists(directory)) return [];

  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = `${directory}/${entry.name}`;

    if (
      entry.name === "node_modules" ||
      entry.name === ".git" ||
      entry.name === "dist" ||
      // Storybook's generated manager bundle contains "@deprecated" strings.
      // It is build output, not source, and must not fail the release pre-push scan.
      entry.name === "storybook-static"
    ) {
      return [];
    }

    return entry.isDirectory() ? walk(path) : [path];
  });
}

const workspace = parse(read("pnpm-workspace.yaml")) as {
  packages: string[];
  catalog: Record<string, string>;
};

/** Expand one `pnpm-workspace.yaml` glob to the directories that own a manifest. */
function expandPattern(pattern: string): string[] {
  const [first, ...rest] = pattern.split("/");

  if (first === undefined) return [];

  const walkSegments = (current: string, remaining: string[]): string[] => {
    const [segment, ...tail] = remaining;

    if (segment === undefined) {
      return exists(`${current}/package.json`) ? [current] : [];
    }

    if (segment !== "*") {
      return walkSegments(`${current}/${segment}`, tail);
    }

    if (!exists(current)) return [];

    return readdirSync(join(root, current), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name !== "node_modules")
      .flatMap((entry) => walkSegments(`${current}/${entry.name}`, tail));
  };

  return walkSegments(first, rest);
}

const workspacePackages = [...new Set(workspace.packages.flatMap(expandPattern))];

const dependencyVersion = (path: string, name: string) => {
  const manifest = json(`${path}/package.json`);

  return (
    manifest.dependencies?.[name] ??
    manifest.devDependencies?.[name] ??
    manifest.peerDependencies?.[name]
  );
};

const catalog = workspace.catalog;

const agentDocs = walk(".").filter((path) => path.endsWith("AGENTS.md"));

describe("agent rule files", () => {
  it("keeps a single instruction format", () => {
    const forbidden = [".cursor", ".cursorrules", ".github/copilot-instructions.md", "CLAUDE.md"];

    expect(forbidden.filter(exists)).toEqual([]);
  });

  it("keeps every AGENTS.md short enough to read", () => {
    const oversized = agentDocs.filter((path) => read(path).split("\n").length > 100);

    expect(oversized).toEqual([]);
  });
});

describe("workspace packages", () => {
  it("resolves nested packages and skips plain directories", () => {
    expect(workspacePackages).toContain("infra");
    expect(workspacePackages).toContain("packages/ui/src/storybook");
    expect(workspacePackages).not.toContain("apps/adapter/src");
  });
});

describe("agent skills", () => {
  const skillFiles = walk(".agents/skills");
  const bytes = skillFiles.reduce((total, path) => total + statSync(join(root, path)).size, 0);
  const skillDirectories = [
    ...new Set(skillFiles.map((path) => path.split("/")[2]).filter((name) => name !== undefined)),
  ];

  it("keeps the skill surface small", () => {
    expect(skillFiles.length).toBeLessThanOrEqual(5);
    expect(bytes).toBeLessThanOrEqual(32_000);
  });

  it("only ships skills for stacks this workspace installs", () => {
    const stacks = {
      hono: "hono",
      next: "next",
      payload: "payload",
      pulumi: "@pulumi/pulumi",
      react: "react",
    } as const;

    const installed = (name: string) =>
      workspacePackages.some((path) => dependencyVersion(path, name) !== undefined);

    const words = (name: string) => name.toLowerCase().split(/[-_.\s]+/u);

    const misplaced = skillDirectories.filter((name) =>
      Object.entries(stacks).some(
        ([token, dependency]) => words(name).includes(token) && !installed(dependency),
      ),
    );

    expect(misplaced).toEqual([]);
  });
});

describe("pinned versions", () => {
  it("moves effect with alchemy", () => {
    expect(catalog.effect).toBe("4.1.2");
    expect(dependencyVersion("infra", "effect")).toBe(catalog.effect);
    expect(dependencyVersion("infra", "@effect/platform-node")).toBe(catalog.effect);
    expect(dependencyVersion("infra", "@effect/platform-bun")).toBe(catalog.effect);

    const alchemy = dependencyVersion("infra", "alchemy");

    expect(alchemy).toBe("2.0.0-beta.85");
    expect(dependencyVersion("infra", "@alchemy.run/cloudflare")).toBe(alchemy);
    expect(dependencyVersion("infra", "@alchemy.run/github")).toBe(alchemy);
    expect(dependencyVersion("infra", "@alchemy.run/axiom")).toBe(alchemy);
  });

  it("keeps the Effect UI snapshot on its own effect", () => {
    const modules = ["@effect/ui", "@effect/ui-kit", "@effect/ui-devtools"].map((name) =>
      dependencyVersion("apps/yufu", name),
    );

    const snapshots = modules.map((url) =>
      url?.match(/^https:\/\/pkg\.pr\.new\/Effect-TS\/ui\/@[^@]+@([0-9a-f]+)$/u),
    );

    const resolved = snapshots.filter((match) => match !== null && match !== undefined);

    expect(resolved).toHaveLength(3);
    expect(new Set(resolved.map((match) => match[1])).size).toBe(1);
    expect(dependencyVersion("apps/yufu", "effect")).toBe("4.1.4");
  });
});

describe("no deprecation paths", () => {
  it("keeps no deprecated variants in source", () => {
    const source = ["apps", "packages"].flatMap((area) =>
      walk(area).filter(
        (path) =>
          /\.[cm]?[jt]sx?$/u.test(path) &&
          !path.includes("node_modules") &&
          !path.includes("__tests__"),
      ),
    );

    const deprecated = source.filter((path) => read(path).includes("@deprecated"));

    expect(deprecated).toEqual([]);
  });
});
