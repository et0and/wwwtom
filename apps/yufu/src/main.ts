import * as stylex from "@stylexjs/stylex";
import { Head } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { styles } from "./styles.stylex";

const sx = (...values: ReadonlyArray<stylex.StyleXStyles>): string =>
  stylex.attrs(...values).class ?? "";

export const YufuPage = Html.component({
  name: "YufuPage",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  head: () => [Head.title("Yufugumi and Company")],
  view: (h) =>
    h.main
      .class(sx(styles.root))
      .children(
        h.header
          .class(sx(styles.header))
          .children(
            h.h1
              .class(sx(styles.wordmark))
              .children("YUFUGUMI AND COMPANY ", h.span.class(sx(styles.cursor)).children("█")),
            h.p.class(sx(styles.tagline)).children("EXPERIMENTAL CREATIVE STUDIO"),
          ),
        h.hr.class(sx(styles.rule)),
        h.section
          .class(sx(styles.section))
          .children(
            h.h2.class(sx(styles.heading)).children("About"),
            h.p
              .class(sx(styles.body))
              .children(
                "Yufugumi and Company is an experimental creative studio.",
                " We make digital and physical things: small tools,",
                " websites, interfaces, printed matter, objects, and the",
                " occasional machine.",
              ),
            h.p
              .class(sx(styles.body))
              .children(
                "The studio is a place to try ideas in public, follow them",
                " until they work, and keep what is useful.",
              ),
          ),
        h.section
          .class(sx(styles.section))
          .children(
            h.h2.class(sx(styles.heading)).children("Work"),
            h.h3.class(sx(styles.subheading)).children("Digital"),
            h.p
              .class(sx(styles.body))
              .children(
                "Websites, tools, and interfaces, built with care and an eye",
                " on the edges.",
              ),
            h.h3.class(sx(styles.subheading)).children("Physical"),
            h.p
              .class(sx(styles.body))
              .children("Print, objects, and small machines. Made by hand, or close", " to it."),
          ),
        h.footer
          .class(sx(styles.footer))
          .children(
            h.hr.class(sx(styles.rule)),
            h.p.class(sx(styles.colophon)).children("~*~ © Yufugumi and Company ~*~"),
            h.p.class(sx(styles.year)).children("2026"),
          ),
      ),
});
