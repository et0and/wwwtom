import { Head } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";
import { AsyncResult } from "effect/reactivity";

import { Session } from "../auth/session";
import { SignIn, SignInMessage } from "../auth/sign-in";
import { Locale, t } from "../i18n/stringsdict";
import { AppRoute } from "../routes";
import { styles, sx } from "../styles.stylex";
import { MangaManifest } from "./manifest";

export const MangaIndex = Html.component({
  name: "MangaIndex",
  props: Schema.Struct({ locale: Locale }),
  model: Schema.Struct({ error: Schema.NullOr(Schema.String) }),
  message: SignInMessage,
  queries: {
    session: { query: Session, args: () => ({}) },
    manifest: { query: MangaManifest, args: () => ({}) },
  },
}).make({
  init: () => ({ error: null }),
  update: {
    ClickedSignIn: ($) => $.run(SignIn.make({})),
    Started: () => ({ error: null }),
    Failed: () => ({ error: "Sign-in failed" }),
  },
  head: ({ props }) => [Head.title(t(props.locale, "mangaArchive"))],
  view: (h, model) => {
    const locale = h.props.locale;
    return h.main.class(sx(styles.root)).children(
      h.table
        .class(sx(styles.table))
        .children(
          h.tbody.children(
            h.tr.children(
              h.td
                .class(sx(styles.mastheadCell))
                .children(
                  h.div.class(sx(styles.brandSmall)).children(t(locale, "mangaArchive")),
                  h.div.class(sx(styles.subbrand)).children(t(locale, "mangaSubbrand")),
                ),
              h.td.class(sx(styles.seal)).children("MK"),
            ),
          ),
        ),
      AsyncResult.match(h.queries.session, {
        onInitial: () =>
          h.table
            .class(sx(styles.table))
            .children(
              h.tbody.children(
                h.tr.children(h.td.class(sx(styles.cell)).children(t(locale, "verifying"))),
              ),
            ),
        onFailure: () =>
          h.table
            .class(sx(styles.table))
            .children(
              h.tbody.children(
                h.tr.children(h.td.class(sx(styles.cell)).children(t(locale, "credentialFailed"))),
              ),
            ),
        onSuccess: (session) => {
          if (session.value === null) {
            return h.table
              .class(sx(styles.table))
              .children(
                h.tbody.children(
                  h.tr.children(h.th.class(sx(styles.label)).children(t(locale, "accessControl"))),
                  h.tr.children(h.td.class(sx(styles.cell)).children(t(locale, "signInPrompt"))),
                  h.tr.children(
                    h.td
                      .class(sx(styles.cell))
                      .children(
                        h.button
                          .class(sx(styles.button))
                          .on("click", SignInMessage.ClickedSignIn())
                          .children(t(locale, "signInButton")),
                      ),
                  ),
                  model.error !== null &&
                    h.tr.children(h.td.class(sx(styles.cell)).children(t(locale, "signInFailed"))),
                ),
              );
          }
          return AsyncResult.match(h.queries.manifest, {
            onInitial: () =>
              h.table
                .class(sx(styles.table))
                .children(
                  h.tbody.children(
                    h.tr.children(h.td.class(sx(styles.cell)).children(t(locale, "loadingTitles"))),
                  ),
                ),
            onFailure: () =>
              h.table
                .class(sx(styles.table))
                .children(
                  h.tbody.children(
                    h.tr.children(
                      h.td.class(sx(styles.cell)).children(t(locale, "titleLoadFailed")),
                    ),
                  ),
                ),
            onSuccess: (manifest) =>
              h.table.class(sx(styles.table)).children(
                h.tbody.children(
                  h.tr.children(h.th.class(sx(styles.label)).children(t(locale, "selectDocument"))),
                  manifest.value.titles.map((title) =>
                    h.tr.children(
                      h.th.class(sx(styles.subhead)).children(title.title),
                      h.td.class(sx(styles.cell)).children(
                        h.a
                          .class(sx(styles.link))
                          .attr(
                            "href",
                            AppRoute.print(AppRoute.MangaReader({ params: { id: title.id } })),
                          )
                          .children(t(locale, "open")),
                      ),
                    ),
                  ),
                ),
              ),
          });
        },
      }),
    );
  },
});
