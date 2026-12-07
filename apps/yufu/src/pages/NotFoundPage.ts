import { Head } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { AppRoute } from "../routes";
import { styles } from "../styles.stylex";
import { sx } from "../ui/uicontext/Sx";

export const NotFoundPage = Html.component({
  name: "NotFoundPage",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  head: () => [Head.title("Not found · Yufugumi and Company")],
  view: (h) =>
    h.article.attrs({ ...sx(styles.notFound) }).children(
      h.p.attrs({ ...sx(styles.colophon) }).children("404"),
      h.h1.attrs({ ...sx(styles.notFoundTitle) }).children("Page not found"),
      h.p
        .attrs({ ...sx(styles.body) })
        .children("The page you asked for does not exist, or it moved."),
      h.a
        .attrs({
          href: AppRoute.print(AppRoute.Index()),
          ...sx(styles.backLink),
        })
        .children("Back to index"),
    ),
});
