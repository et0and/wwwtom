import { ex } from "../expressions";
import type { Env } from "../model";
import { secret } from "./secrets";

const prNumberExpression = ex("github.event.pull_request.number");

export const prStage = `pr-${prNumberExpression}`;

export const previewConcurrencyGroup = `preview-${prNumberExpression}`;

export const storybookPreviewConcurrencyGroup = `storybook-preview-${prNumberExpression}`;

export const notClosedAction = "github.event.action != 'closed'";

export const closedAction = "github.event.action == 'closed'";

export const previewSuccessEnv: Env = { PREVIEW_STATUS: "success" };

export const previewFailureEnv: Env = {
  PREVIEW_STATUS: "failure",
  PREVIEW_RUN_URL: ex(
    "format('{0}/{1}/actions/runs/{2}', github.server_url, github.repository, github.run_id)",
  ),
};

export const storybookPreviewEnv = (stage: string): Env => ({
  ALCHEMY_STAGE: stage,
  PULL_REQUEST: prNumberExpression,
  CLOUDFLARE_ACCOUNT_ID: secret("CLOUDFLARE_DEFAULT_ACCOUNT_ID"),
  CLOUDFLARE_API_TOKEN: secret("CLOUDFLARE_API_TOKEN"),
  ALCHEMY_ENV_FILE: "/dev/null",
  GITHUB_TOKEN: ex("github.token"),
});

export const previewEnv = (stage: string): Env => ({
  ALCHEMY_STAGE: stage,
  PULL_REQUEST: prNumberExpression,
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
  GITHUB_TOKEN: ex("github.token"),
});
