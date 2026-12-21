import { Effect, Schema } from "effect";
import { CmsSlug } from "@tom/schemas/cms";
import type { CmsCategory, CmsListResponse, CmsPost, CmsPostSummary } from "@tom/schemas/cms";
import { HttpStatus } from "@tom/constants/http";
import { HttpError } from "@tom/types/errors";
import { adapterRequest, callSophie, runSophieRequest, runSophieRequestOrNull } from "./api";

const decodeCategoryFilter = (
  category: string | null,
): Effect.Effect<CmsSlug | null, HttpError> => {
  if (category === null || category === "") return Effect.succeed(null);
  return Schema.decodeEffect(CmsSlug)(category).pipe(
    Effect.mapError(
      () =>
        new HttpError({
          message: `Invalid category: ${category}`,
          status: HttpStatus.BadRequest,
        }),
    ),
  );
};

export const PAGES_CATEGORY: CmsSlug = Schema.decodeSync(CmsSlug)("pages");

export const ABOUT_SLUG = "about";

export const listPosts = (
  page: number,
  category: string | null = null,
): Effect.Effect<CmsListResponse<CmsPostSummary>, HttpError> =>
  Effect.flatMap(decodeCategoryFilter(category), (slug) => {
    const baseQuery = { page, pageSize: 10, excludeCategory: PAGES_CATEGORY };
    const query = slug === null ? baseQuery : { ...baseQuery, category: slug };
    return adapterRequest(() => callSophie().content.posts.summary.get({ query }));
  });

export const getPost = (slug: string): Effect.Effect<CmsPost, HttpError> =>
  adapterRequest(() => callSophie().content.posts({ slug }).get());

export const listCategories: Effect.Effect<ReadonlyArray<CmsCategory>, HttpError> = adapterRequest(
  () => callSophie().content.categories.get(),
);

export const fetchPosts = (
  page: number,
  category: string | null = null,
): Promise<CmsListResponse<CmsPostSummary>> =>
  runSophieRequest(listPosts(page, category), "sophie.listPosts");

export const fetchPost = (slug: string): Promise<CmsPost | null> =>
  runSophieRequestOrNull(getPost(slug), "sophie.getPost");

export const fetchCategories = (): Promise<ReadonlyArray<CmsCategory>> =>
  runSophieRequest(listCategories, "sophie.listCategories");

export const fetchAbout = (): Promise<CmsPost | null> =>
  runSophieRequestOrNull(getPost(ABOUT_SLUG), "sophie.getAbout");
