import { Head } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { QUOTES, QuoteSize } from "../home/quotes";
import { styles } from "../styles.stylex";
import { type Style, sx } from "../ui/uicontext/Sx";

const QUOTE_KEY = "yufu-quote";

const nextQuoteIndex = () => {
  const stored = sessionStorage.getItem(QUOTE_KEY);
  const previous = stored === null ? -1 : Number.parseInt(stored, 10);
  const index = Number.isInteger(previous) && previous >= 0 ? (previous + 1) % QUOTES.length : 0;
  sessionStorage.setItem(QUOTE_KEY, String(index));
  return index;
};

const HomeModel = Schema.Struct({
  index: Schema.Number,
});

const quoteStyles = {
  four: styles.quoteFour,
  short: styles.quoteShort,
  medium: styles.quoteMedium,
} satisfies Record<QuoteSize, Style>;

export const HomePage = Html.component({
  name: "HomePage",
  model: HomeModel,
  message: Schema.Never,
}).make({
  init: () => ({ index: nextQuoteIndex() }),
  update: ($) => $.model,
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
