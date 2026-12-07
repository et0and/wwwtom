import { Head, Subscription, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema, Stream } from "effect";

import { QUOTES, QuoteSize } from "../home/quotes";
import { styles } from "../styles.stylex";
import { type Style, sx } from "../ui/uicontext/Sx";

const HomeModel = Schema.Struct({
  index: Schema.Number,
});

const HomeMessage = UiSchema.TaggedEnum({
  Advanced: {},
});

const quoteStyles = {
  four: styles.quoteFour,
  short: styles.quoteShort,
  medium: styles.quoteMedium,
} satisfies Record<QuoteSize, Style>;

export const HomePage = Html.component({
  name: "HomePage",
  model: HomeModel,
  message: HomeMessage,
}).make({
  init: () => ({ index: 0 }),
  update: ($, message) =>
    HomeMessage.match(message, {
      Advanced: () => ({
        index: ($.model.index + 1) % QUOTES.length,
      }),
    }),
  subscriptions: () =>
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
      ? []
      : [
          Subscription.make(
            "quote-cycle",
            Stream.tick("5 seconds").pipe(Stream.drop(1), Stream.as(HomeMessage.Advanced())),
          ),
        ],
  head: () => [Head.title("Yufugumi and Company")],
  view: (h, model) => {
    const quote = QUOTES[model.index] ?? QUOTES[0];
    return h.article
      .attrs({ ...sx(styles.home) })
      .children(
        h.blockquote.attrs({ ...sx(styles.quote, quoteStyles[quote.size]) }).children(quote.text),
      );
  },
});
