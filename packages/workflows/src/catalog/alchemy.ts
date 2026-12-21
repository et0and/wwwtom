import { ex } from "../expressions";
import type { Env, Expression, RunStep } from "../model";
import { secret } from "./secrets";

export const stageExpression: Expression = ex(
  "github.event_name == 'push' && 'staging' || inputs.stage",
);

export const stageLabel = `Deploy ${stageExpression}`;

export const stageConcurrencyGroup = `deploy-${stageExpression}`;

const pipelineStacks = ["shared", "turbo", "api", "adapter", "web", "sophie", "yufu"] as const;

const storybookStacks = ["storybook"] as const;

const zoneStacks = ["edge"] as const;

const onDemandStacks = ["runner"] as const;

export const auxiliaryStacks = [...zoneStacks, ...onDemandStacks] as const;

export const deployStacks = [...pipelineStacks, ...storybookStacks] as const;

export const edgeStacks = zoneStacks;

export const previewStacks = [
  ...pipelineStacks.filter((stack) => stack !== "turbo"),
  "preview",
] as const;

const destroyOnlyStacks = ["editor"] as const;

export type DeployStack = (typeof deployStacks)[number];
export type PreviewStack = (typeof previewStacks)[number];
export type EdgeStack = (typeof edgeStacks)[number];
export type AuxiliaryStack = (typeof auxiliaryStacks)[number];
export type DestroyStack = DeployStack | PreviewStack | (typeof destroyOnlyStacks)[number];

export const deployChain = (
  stacks: ReadonlyArray<DeployStack | PreviewStack | EdgeStack>,
): string => stacks.map((stack) => `pnpm deploy:${stack} --yes`).join(" &&\n");

export const destroyStacks = [
  "yufu",
  "storybook",
  "sophie",
  "web",
  "editor",
  "adapter",
  "api",
  "turbo",
  "shared",
] as const;

export const previewDestroyStacks = [
  "yufu",
  "web",
  "editor",
  "sophie",
  "adapter",
  "api",
  "shared",
] as const;

export const sweepDestroyStacks = ["storybook", ...previewDestroyStacks] as const;

export const destroySteps = (stacks: ReadonlyArray<DestroyStack>): ReadonlyArray<RunStep> =>
  stacks.map((stack, index) =>
    index === 0
      ? { name: `Destroy ${stack} preview stage`, run: `pnpm destroy:${stack} --yes` }
      : {
          name: `Destroy ${stack} preview stage`,
          if: "always()",
          run: `pnpm destroy:${stack} --yes`,
        },
  );

export const alchemyEnv = (stage: Expression): Env => ({
  ALCHEMY_STAGE: stage,
  CLOUDFLARE_ACCOUNT_ID: secret("CLOUDFLARE_DEFAULT_ACCOUNT_ID"),
  CLOUDFLARE_API_TOKEN: secret("CLOUDFLARE_API_TOKEN"),
  INFISICAL_CLIENT_ID: secret("INFISICAL_CLIENT_ID"),
  INFISICAL_CLIENT_SECRET: secret("INFISICAL_CLIENT_SECRET"),
  INFISICAL_PROJECT_ID: secret("INFISICAL_PROJECT_ID"),
  INFISICAL_SECRET_PATH: secret("INFISICAL_SECRET_PATH"),
  INFISICAL_ENVIRONMENT: secret("INFISICAL_ENVIRONMENT"),
  INFISICAL_IDENTITY_ID: secret("INFISICAL_IDENTITY_ID"),
  INFISICAL_OIDC_AUDIENCE: secret("INFISICAL_OIDC_AUDIENCE"),
  INFISICAL_SITE_URL: secret("INFISICAL_SITE_URL"),
  AXIOM_TOKEN: secret("AXIOM_TOKEN"),
  ALCHEMY_ENV_FILE: "/dev/null",
});
