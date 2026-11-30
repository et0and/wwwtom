import { Head } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";
import { AsyncResult } from "effect/reactivity";

import { Session } from "../auth/session";
import { SignIn, SignInMessage } from "../auth/sign-in";
import { AppRoute } from "../routes";
import { styles, sx } from "../styles.stylex";
import { MangaManifest } from "./manifest";

export const MangaIndex = Html.component({
  name: "MangaIndex",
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
  head: () => [Head.title("Manga")],
  view: (h, model) =>
    h.main.class(sx(styles.root)).children(
      h.table
        .class(sx(styles.table))
        .children(
          h.tbody.children(
            h.tr.children(
              h.td
                .class(sx(styles.mastheadCell))
                .children(
                  h.div.class(sx(styles.brandSmall)).children("MANGA ARCHIVE"),
                  h.div.class(sx(styles.subbrand)).children("漫画保管庫 / READER ACCESS"),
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
                h.tr.children(
                  h.td.class(sx(styles.cell)).children("VERIFYING CREDENTIALS / 認証確認中..."),
                ),
              ),
            ),
        onFailure: () =>
          h.table
            .class(sx(styles.table))
            .children(
              h.tbody.children(
                h.tr.children(
                  h.td.class(sx(styles.cell)).children("CREDENTIAL CHECK FAILED / 認証失敗"),
                ),
              ),
            ),
        onSuccess: (session) => {
          if (session.value === null) {
            return h.table
              .class(sx(styles.table))
              .children(
                h.tbody.children(
                  h.tr.children(
                    h.th.class(sx(styles.label)).children("ACCESS CONTROL / アクセス管理"),
                  ),
                  h.tr.children(
                    h.td
                      .class(sx(styles.cell))
                      .children(
                        "SIGN IN WITH GITHUB TO READ MANGA. / 漫画を読むにはログインしてください。",
                      ),
                  ),
                  h.tr.children(
                    h.td
                      .class(sx(styles.cell))
                      .children(
                        h.button
                          .class(sx(styles.button))
                          .on("click", SignInMessage.ClickedSignIn())
                          .children("SIGN IN WITH GITHUB"),
                      ),
                  ),
                  model.error !== null &&
                    h.tr.children(h.td.class(sx(styles.cell)).children(model.error)),
                ),
              );
          }
          return AsyncResult.match(h.queries.manifest, {
            onInitial: () =>
              h.table
                .class(sx(styles.table))
                .children(
                  h.tbody.children(
                    h.tr.children(
                      h.td.class(sx(styles.cell)).children("LOADING TITLES / 読目を読み込み中..."),
                    ),
                  ),
                ),
            onFailure: () =>
              h.table
                .class(sx(styles.table))
                .children(
                  h.tbody.children(
                    h.tr.children(
                      h.td.class(sx(styles.cell)).children("COULD NOT LOAD THE MANGA LIST"),
                    ),
                  ),
                ),
            onSuccess: (manifest) =>
              h.table.class(sx(styles.table)).children(
                h.tbody.children(
                  h.tr.children(
                    h.th.class(sx(styles.label)).children("AVAILABLE TITLES / 収録作品"),
                  ),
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
                          .children("OPEN →"),
                      ),
                    ),
                  ),
                ),
              ),
          });
        },
      }),
    ),
});
