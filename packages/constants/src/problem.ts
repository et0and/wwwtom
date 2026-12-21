export const PROBLEM_JSON_MEDIA_TYPE = "application/problem+json";

export const ProblemType = {
  AboutBlank: "about:blank",
  Validation: "https://errors.tom.so/validation",
  Unauthorized: "https://errors.tom.so/unauthorized",
  Forbidden: "https://errors.tom.so/forbidden",
  NotFound: "https://errors.tom.so/not-found",
  Conflict: "https://errors.tom.so/conflict",
  Upstream: "https://errors.tom.so/upstream",
} as const;

export type ProblemType = (typeof ProblemType)[keyof typeof ProblemType];
