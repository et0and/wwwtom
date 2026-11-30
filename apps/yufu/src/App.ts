import { Command, Head, Router, UiSchema } from "@effect/ui";
import { Html, HtmlHead } from "@effect/ui/html";
import { Effect, Schema } from "effect";

import { Locale, localeCodes, locales, t } from "./i18n/stringsdict";
import { Exam, Home } from "./main";
import { MangaIndex } from "./manga/MangaIndex";
import { MangaReader } from "./manga/MangaReader";
import { Passport } from "./passport/PassportPage";
import { AppRoute } from "./routes";
import { styles, sx } from "./styles.stylex";

export const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  ChangedLocale: { locale: Locale },
  LocaleApplied: {},
});

export const SetDocumentLang = Command.make(
  "SetDocumentLang",
  { args: { locale: Locale } },
  ({ locale }) =>
    Effect.sync(() => {
      document.documentElement.lang = locale;
    }).pipe(Effect.as(AppMessage.LocaleApplied())),
);

export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute, locale: Locale }),
  model: Schema.Struct({ route: AppRoute, locale: Locale }),
  message: AppMessage,
}).make({
  init: ($) => ({ route: $.props.route, locale: $.props.locale }),
  update: {
    ChangedRoute: ($, { route }) => ({ ...$.model, route }),
    ChangedLocale: ($, { locale }) => $.evolve({ locale }).run(SetDocumentLang.make({ locale })),
    LocaleApplied: ($) => $.model,
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) => AppMessage.ChangedRoute({ route })),
  ],
  head: ({ model }) => [
    Head.titleTemplate((title) => `${title} - YUFUGUMI HOLDINGS`),
    HtmlHead.lang(model.locale),
  ],
  view: (h, model) =>
    h.div.children(
      AppRoute.match(model.route, {
        Home: () => Home(h, { props: { locale: model.locale } }),
        MangaIndex: () => MangaIndex(h, { key: "/manga", props: { locale: model.locale } }),
        MangaReader: (route) =>
          MangaReader(h, {
            key: route.params.id,
            props: { id: route.params.id, locale: model.locale },
          }),
        Passport: () => Passport(h, { key: "/passport", props: { locale: model.locale } }),
        Exam: () => Exam(h, { key: "/exam", props: { locale: model.locale } }),
        NotFound: () =>
          h.main
            .class(sx(styles.root))
            .children(
              h.table
                .class(sx(styles.table))
                .children(
                  h.tbody.children(
                    h.tr.children(
                      h.th.class(sx(styles.label)).children(t(model.locale, "notFound")),
                    ),
                    h.tr.children(
                      h.td.class(sx(styles.cell)).children(t(model.locale, "notFoundBody")),
                    ),
                  ),
                ),
            ),
      }),
      h.nav
        .class("language-switcher")
        .attr("aria-label", "Language")
        .children(
          ...locales.flatMap((locale, index) => {
            const separator = index > 0 ? [h.span.attr("aria-hidden", "true").children(" / ")] : [];
            const control = [
              h.button
                .class("language-link")
                .attr("lang", locale)
                .attr("type", "button")
                .attr("aria-current", locale === model.locale ? "page" : "false")
                .on("click", AppMessage.ChangedLocale({ locale }))
                .children(localeCodes[locale]),
            ];
            return [...separator, ...control];
          }),
        ),
    ),
});
