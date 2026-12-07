import { Head } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { styles } from "../styles.stylex";
import { sx } from "../ui/uicontext/Sx";

export const HomePage = Html.component({
  name: "HomePage",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  head: () => [Head.title("Yufugumi and Company")],
  view: (h) =>
    h.article
      .attrs({ ...sx(styles.home) })
      .children(
        h.section
          .attrs({ ...sx(styles.section) })
          .children(
            h.h1.attrs({ ...sx(styles.heading) }).children("About"),
            h.p
              .attrs({ ...sx(styles.body) })
              .children(
                "Yufugumi and Company is an experimental creative studio.",
                " We make digital and physical things: small tools,",
                " websites, interfaces, printed matter, objects, and the",
                " occasional machine.",
              ),
            h.p
              .attrs({ ...sx(styles.body) })
              .children(
                "The studio is a place to try ideas in public, follow them",
                " until they work, and keep what is useful.",
              ),
          ),
        h.section
          .attrs({ ...sx(styles.section) })
          .children(
            h.h2.attrs({ ...sx(styles.heading) }).children("Work"),
            h.h3.attrs({ ...sx(styles.subheading) }).children("Digital"),
            h.p
              .attrs({ ...sx(styles.body) })
              .children(
                "Websites, tools, and interfaces, built with care and an eye",
                " on the edges.",
              ),
            h.h3.attrs({ ...sx(styles.subheading) }).children("Physical"),
            h.p
              .attrs({ ...sx(styles.body) })
              .children("Print, objects, and small machines. Made by hand, or close", " to it."),
          ),
        h.footer
          .attrs({ ...sx(styles.footer) })
          .children(
            h.hr.attrs({ ...sx(styles.rule) }),
            h.p.attrs({ ...sx(styles.colophon) }).children("~*~ © Yufugumi and Company ~*~"),
            h.p.attrs({ ...sx(styles.year) }).children("2026"),
          ),
      ),
});
