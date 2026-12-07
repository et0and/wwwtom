import { Router, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ShaderPage } from "./pages/ShaderPage";
import { AppRoute } from "./routes";
import { styles } from "./styles.stylex";
import { sx } from "./ui/uicontext/Sx";

export const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
});
export type AppMessage = typeof AppMessage.Type;

export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({ route: AppRoute }),
  message: AppMessage,
}).make({
  init: ($) => ({ route: $.props.route }),
  update: ($, message) =>
    AppMessage.match(message, {
      ChangedRoute: ({ route }) => ({ route }),
    }),
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) => AppMessage.ChangedRoute({ route })),
  ],
  view: (h, { route }) =>
    h.div.attrs({ ...sx(styles.shell) }).children(
      h.header.attrs({ ...sx(styles.siteHeader) }).children(
        h.p.attrs({ ...sx(styles.wordmark) }).children(
          h.a
            .attrs({
              href: AppRoute.print(AppRoute.Index()),
              ...sx(styles.wordmarkLink),
            })
            .children(
              "YUFUGUMI AND COMPANY ",
              h.span.attrs({ "aria-hidden": "true", ...sx(styles.cursor) }).children("█"),
            ),
        ),
        h.nav.attrs({ "aria-label": "Site", ...sx(styles.nav) }).children(
          h.a
            .attrs({
              href: AppRoute.print(AppRoute.Index()),
              "aria-current": route._tag === "Index" ? "page" : undefined,
              ...sx(styles.navLink, route._tag === "Index" && styles.navLinkCurrent),
            })
            .children("Index"),
          h.a
            .attrs({
              href: AppRoute.print(AppRoute.Shader()),
              "aria-current": route._tag === "Shader" ? "page" : undefined,
              ...sx(styles.navLink, route._tag === "Shader" && styles.navLinkCurrent),
            })
            .children("Shader"),
        ),
      ),
      h.main.attrs({ ...sx(styles.main) }).children(
        AppRoute.match(route, {
          Index: (current) => HomePage(h, { key: AppRoute.printPath(current) }),
          Shader: (current) => ShaderPage(h, { key: AppRoute.printPath(current) }),
          NotFound: (current) => NotFoundPage(h, { key: AppRoute.printPath(current) }),
        }),
      ),
    ),
});
