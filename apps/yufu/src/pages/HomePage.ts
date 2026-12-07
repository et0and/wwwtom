import { Head, Subscription, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Effect, Schema, Stream } from "effect";

import { generateChipImages, readChipSeed } from "../home/chip";
import { styles } from "../styles.stylex";
import { sx } from "../ui/uicontext/Sx";

const HomeModel = Schema.Struct({
  images: Schema.Array(Schema.String),
  current: Schema.Number,
});

const HomeMessage = UiSchema.TaggedEnum({
  Advanced: {},
});

export const HomePage = Html.component({
  name: "HomePage",
  model: HomeModel,
  message: HomeMessage,
}).make({
  init: () => ({
    images: Effect.runSync(generateChipImages(readChipSeed(), 4)),
    current: 0,
  }),
  update: ($, message) =>
    HomeMessage.match(message, {
      Advanced: () => ({
        ...$.model,
        current: ($.model.current + 1) % Math.max($.model.images.length, 1),
      }),
    }),
  subscriptions: ({ model }) =>
    model.images.length < 2
      ? []
      : [
          Subscription.make(
            "die-cycle",
            Stream.tick("10 seconds").pipe(Stream.as(HomeMessage.Advanced())),
          ),
        ],
  head: () => [Head.title("Yufugumi and Company")],
  view: (h, model) => {
    const source = model.images[model.current] ?? model.images[0];
    return h.article.attrs({ ...sx(styles.home) }).children(
      source === undefined
        ? null
        : h.img.attrs({
            src: source,
            alt: "Generated chip floorplan artwork",
            width: "1568",
            height: "985",
            ...sx(styles.homeImage),
          }),
    );
  },
});
