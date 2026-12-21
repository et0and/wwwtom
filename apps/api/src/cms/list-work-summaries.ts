import { Elysia } from "elysia";
import { listWorkSummaries } from "./operations";
import { cmsListQuerySchema, cmsWorkSummaryListSchema, runListQuery } from "./shared";

export const listWorkSummariesRoute = new Elysia().get(
  "/works/summary",
  ({ query, request }) =>
    runListQuery(request, query, "list_work_summaries", false, listWorkSummaries),
  {
    query: cmsListQuerySchema,
    response: { 200: cmsWorkSummaryListSchema },
    detail: {
      description: "List work summaries, no body (drafts need a session)",
      tags: ["cms"],
    },
  },
);
