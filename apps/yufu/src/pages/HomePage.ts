import { Head } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { styles } from "../styles.stylex";
import { sx } from "../ui/uicontext/Sx";
import dieShot from "./die-shot.webp";

export const HomePage = Html.component({
  name: "HomePage",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  head: () => [Head.title("Yufugumi and Company")],
  view: (h) =>
    h.article.attrs({ ...sx(styles.home) }).children(
      h.img.attrs({
        src: dieShot,
        alt: "Micrograph of a silicon die",
        width: "1568",
        height: "985",
        ...sx(styles.homeImage),
      }),
    ),
});
