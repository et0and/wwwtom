import { describe, expect, it } from "vitest";
import { Effect, Result, Schema } from "effect";
import { parse } from "yaml";
import type { Definition } from "../builders";
import { deployChain, deployStacks } from "../catalog/alchemy";
import { ocGate } from "../definitions/actions/oc-gate";
import { setup } from "../definitions/actions/setup";
import { ci } from "../definitions/ci";
import { deploy } from "../definitions/deploy";
import { preview } from "../definitions/preview";
import { previewStorybook } from "../definitions/preview-storybook";
import { previewSweep } from "../definitions/preview-sweep";
import { CompositeAction } from "../model";
import { renderDefinition } from "../render";
import { definitions } from "../registry";

const render = async (definition: Definition) =>
  (await Effect.runPromise(renderDefinition(definition))).contents;

const jobsOf = (contents: string) =>
  (parse(contents) as { jobs: Record<string, { steps: ReadonlyArray<Record<string, string>> }> })
    .jobs;

const stepsOf = (contents: string, job: string) => jobsOf(contents)[job]?.steps ?? [];

describe("renderDefinition", () => {
  it.each(definitions)("renders $path", async (definition) => {
    expect(await render(definition)).toMatchSnapshot(definition.path);
  });

  it("covers exactly the committed definitions", () => {
    expect(definitions.map((definition) => definition.path)).toEqual([
      ".github/workflows/ci.yml",
      ".github/workflows/deploy.yml",
      ".github/workflows/e2e.yml",
      ".github/workflows/mutation.yml",
      ".github/workflows/release.yml",
      ".github/workflows/srht.yml",
      ".github/workflows/preview.yml",
      ".github/workflows/preview-storybook.yml",
      ".github/workflows/preview-sweep.yml",
      ".github/workflows/purge-cache.yml",
      ".github/workflows/pr-review.yml",
      ".github/workflows/pr-comments.yml",
      ".github/workflows/opencode.yml",
      ".github/actions/setup/action.yml",
      ".github/actions/oc-gate/action.yml",
    ]);
  });

  it("pins actions to commit SHAs", async () => {
    const contents = await render(ci);
    expect(contents).toContain("actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1");
    expect(contents).not.toMatch(/actions\/checkout@v\d/);
  });

  it("gates CI on generated files, typecheck, lint and tests", async () => {
    const names = stepsOf(await render(ci), "test").map((step) => step.name);
    expect(names).toEqual([
      "Checkout",
      undefined,
      "Check generated DB types are current",
      "Check generated workflows are current",
      "Run typecheck",
      "Run lint",
      "Run unit tests",
      undefined,
      "Run route-contract model tests",
    ]);
  });

  it("keeps the dispatched stage in the deploy concurrency group", async () => {
    const contents = await render(deploy);
    expect(contents).toContain(
      "group: deploy-${{ github.event_name == 'push' && 'staging' || inputs.stage }}",
    );
  });

  it("runs the deploy chain in dependency order", async () => {
    const [deployStep] = stepsOf(await render(deploy), "deploy").filter(
      (step) => step.name === "Deploy infrastructure",
    );
    expect(deployStep?.run).toBe(deployChain(deployStacks));
  });

  it("emits the bash array expansion unescaped in the gate script", async () => {
    const contents = await render(ocGate);
    expect(contents).toContain('for trigger in "${triggers[@]}"; do');
    expect(contents).not.toContain("\\${triggers[@]}");
  });

  it("passes the setup toggle inputs through to the composite", async () => {
    const contents = await render(setup);
    expect(contents).toContain("if: ${{ inputs.install-playwright == 'true' }}");
  });

  it("requires a shell on composite run steps", () => {
    const withoutShell = Schema.decodeUnknownResult(CompositeAction)({
      name: "Bad",
      description: "Bad",
      runs: { using: "composite", steps: [{ run: "echo hi" }] },
    });
    const withShell = Schema.decodeResult(CompositeAction)({
      name: "Good",
      description: "Good",
      runs: { using: "composite", steps: [{ run: "echo hi", shell: "bash" }] },
    });
    expect(Result.isFailure(withoutShell)).toBe(true);
    expect(Result.isSuccess(withShell)).toBe(true);
  });

  it("keeps preview jobs off production credentials", async () => {
    const contents = await render(preview);
    const jobs = (parse(contents) as { jobs: Record<string, { environment?: string }> }).jobs;

    // Deploy and destroy both plan preview stacks, so both read the preview
    // Infisical environment and use the preview token.
    expect(jobs.deploy?.environment).toBe("preview");
    expect(jobs.destroy?.environment).toBe("preview");
    expect(contents).toContain("secrets.CLOUDFLARE_PREVIEW_API_TOKEN");
    expect(contents).toContain("secrets.INFISICAL_ENVIRONMENT");
    expect(contents).not.toContain("secrets.CLOUDFLARE_API_TOKEN");
    expect(contents).not.toContain("secrets.TOM_SECRETS");
    expect(contents).toContain("head.repo.full_name == github.repository");
  });

  it("gives Storybook previews the same gate and credentials", async () => {
    const contents = await render(previewStorybook);
    const jobs = (parse(contents) as { jobs: Record<string, { environment?: string }> }).jobs;

    expect(jobs.deploy?.environment).toBe("preview");
    expect(jobs.destroy?.environment).toBe("preview");
    expect(contents).toContain("secrets.CLOUDFLARE_PREVIEW_API_TOKEN");
    expect(contents).not.toContain("secrets.CLOUDFLARE_API_TOKEN");
    expect(contents).toContain("head.repo.full_name == github.repository");
  });

  it("sweeps preview stages with preview credentials", async () => {
    const contents = await render(previewSweep);
    const jobs = (parse(contents) as { jobs: Record<string, { environment?: string }> }).jobs;

    expect(jobs.sweep?.environment).toBe("preview");
    expect(contents).toContain("secrets.CLOUDFLARE_PREVIEW_API_TOKEN");
    expect(contents).not.toContain("secrets.CLOUDFLARE_API_TOKEN");
  });
});
