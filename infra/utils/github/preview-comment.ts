import * as GitHub from "@alchemy.run/github";
import { Effect, Option, Schema } from "effect";

const PullRequestNumber = Schema.FiniteFromString.check(Schema.isInt(), Schema.isGreaterThan(0));

export const previewPullRequestNumber = (value: string | undefined): Option.Option<number> =>
  Option.fromNullishOr(Option.getOrUndefined(Schema.decodeUnknownOption(PullRequestNumber)(value)));

export type PreviewStatus = "success" | "failure";

type PreviewApp = {
  readonly name: string;
  readonly url: string;
};

type PreviewCommentProps = {
  readonly id: string;
  readonly apps: ReadonlyArray<PreviewApp>;
  readonly status?: PreviewStatus;
  readonly runUrl?: string;
};

const builtCommit = (): string => process.env.GITHUB_SHA?.slice(0, 7) ?? "unknown";

const appLinks = (apps: ReadonlyArray<PreviewApp>): ReadonlyArray<string> =>
  apps.map((app) => `- [${app.name}](${app.url})`);

export const previewCommentBody = (
  apps: ReadonlyArray<PreviewApp>,
  status: PreviewStatus = "success",
  runUrl?: string,
): string =>
  status === "failure"
    ? [
        "## Preview deploy failed",
        "",
        "The preview deploy did not update these links; they may be unavailable or still point at an older commit.",
        "",
        ...appLinks(apps),
        "",
        `Failed on commit ${builtCommit()}.`,
        ...(runUrl === undefined ? [] : ["", `[Workflow run](${runUrl})`]),
        "",
        "_This comment updates on each push._",
      ].join("\n")
    : [
        "## Preview deployed",
        "",
        ...appLinks(apps),
        "",
        `Built from commit ${builtCommit()}.`,
        "",
        "_This comment updates on each push._",
      ].join("\n");

export const previewComment = ({ id, apps, status = "success", runUrl }: PreviewCommentProps) =>
  Effect.gen(function* () {
    const issueNumber = previewPullRequestNumber(process.env.PULL_REQUEST);
    if (Option.isNone(issueNumber)) return;

    yield* GitHub.Comment(id, {
      owner: "et0and",
      repository: "wwwtom",
      issueNumber: issueNumber.value,
      body: previewCommentBody(apps, status, runUrl),
    });
  });
