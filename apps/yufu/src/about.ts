import * as stylex from "@stylexjs/stylex";
import { Head } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { aboutStyles } from "./about.stylex";
import { styles } from "./styles.stylex";

const sx = (...values: ReadonlyArray<stylex.StyleXStyles>): string =>
  stylex.attrs(...values).class ?? "";

const heroText = "Yufugumi is the office and design studio of Tom Tremaine.";

const words = [
  "Design",
  "Digital Stuff",
  "Websites",
  "Interfaces",
  "Small Tools",
  "Printed Matter",
  "Objects",
  "Type Design",
  "Identity",
  "Editorial",
  "Experiments",
  "Machines",
] as const;

const whatRows = [
  {
    title: "01 / Design",
    desc: "Design is at the center of the practice: identities, interfaces, objects and printed matter, made with care and an eye on the edges.",
    svc: "Identity / Art Direction / Type Design / Editorial / Print / Packaging / Objects / Illustration / Photography Direction",
  },
  {
    title: "02 / Digital",
    desc: "Websites, tools and interfaces, built with care and an eye on the edges.",
    svc: "Websites / Interfaces / Digital Products / Design Systems / Prototyping / Creative Development / Motion / Small Tools",
  },
  {
    title: "03 / Practice",
    desc: "A place for trying ideas in public, following them until they work, and keeping what is useful.",
    svc: "Experiments / Ongoing Design / Collaborations / Workshops / Design Critiques / Writing / Research / Small Machines",
  },
] as const;

const clients = [
  { name: "Northstar", tone: "caps", mark: "diamond" },
  { name: "Lumen", tone: "title", mark: "dot" },
  { name: "fieldwork", tone: "lower", mark: "ring" },
  { name: "MONO", tone: "wide", mark: "square" },
  { name: "Kite", tone: "title", mark: "tri" },
  { name: "orbit", tone: "lowerWide", mark: "ring" },
  { name: "Atlas", tone: "title", mark: "slash" },
  { name: "Quill", tone: "title", mark: "bar" },
  { name: "tidal", tone: "lower", mark: "dot" },
  { name: "HARBOR", tone: "wide", mark: "square" },
  { name: "Nimbus", tone: "title", mark: "diamond" },
  { name: "verve", tone: "lowerWide", mark: "slash" },
] as const;

const markStyles = {
  dot: aboutStyles.markDot,
  ring: aboutStyles.markRing,
  square: aboutStyles.markSquare,
  diamond: aboutStyles.markDiamond,
  bar: aboutStyles.markBar,
  slash: aboutStyles.markSlash,
  tri: aboutStyles.markTri,
} as const;

const toneStyles = {
  caps: aboutStyles.clientCaps,
  wide: aboutStyles.clientWide,
  title: aboutStyles.clientTitle,
  lower: aboutStyles.clientLower,
  lowerWide: aboutStyles.clientLowerWide,
} as const;

export const AboutPage = Html.component({
  name: "AboutPage",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  head: () => [Head.title("Yufugumi 由布組 — Office and Design Studio")],
  view: (h) => {
    const logoGrid = () =>
      h.div
        .class(sx(aboutStyles.logoGrid))
        .children(words.map((word) => h.div.class(sx(aboutStyles.logoWord)).children(word)));

    const whatRow = (row: (typeof whatRows)[number], first: boolean) => {
      const cell = first ? aboutStyles.firstCell : null;
      return h.div
        .class(sx(first ? aboutStyles.firstRow : aboutStyles.whatRow))
        .children(
          h.h3.class(sx(aboutStyles.rowTitle, cell)).children(row.title),
          h.p.class(sx(aboutStyles.rowDesc, cell)).children(row.desc),
          h.p.class(sx(aboutStyles.rowSvc, cell)).children(row.svc),
        );
    };

    const kanjiDepth = 18;
    const kanjiLayers = Array.from({ length: kanjiDepth }, (_, index) => {
      const t = index / (kanjiDepth - 1);
      const edge = t > 0.88 ? ((t - 0.88) / 0.12) ** 2 * 160 : 0;
      const sheen =
        42 * Math.exp(-Math.pow((t - 0.42) / 0.14, 2)) +
        24 * Math.exp(-Math.pow((t - 0.7) / 0.08, 2));
      const shade = Math.min(255, Math.round(5 + 40 * Math.pow(t, 1.6) + sheen + edge));
      return h.div
        .class(sx(aboutStyles.kanjiLayer))
        .attr("aria-hidden", "true")
        .style({
          color: `rgb(${shade}, ${shade}, ${Math.min(255, shade + 4)})`,
          transform: `translateZ(-${(0.42 - t * 0.4).toFixed(3)}em)`,
        })
        .children("由布組");
    });

    return h.main.class(sx(aboutStyles.root)).children(
      h.div.class(sx(aboutStyles.hero)).children(
        h.div.class(sx(aboutStyles.videoWrap)).children(
          h.div
            .class(sx(aboutStyles.kanjiStage))
            .style({ perspective: "1200px" })
            .attr("role", "img")
            .attr("aria-label", "由布組")
            .children(
              h.div
                .class(sx(aboutStyles.kanjiRotator))
                .children(
                  ...kanjiLayers,
                  h.div
                    .class(sx(aboutStyles.kanjiBevel))
                    .attr("aria-hidden", "true")
                    .children("由布組"),
                  h.div
                    .class(sx(aboutStyles.kanjiFace))
                    .attr("aria-hidden", "true")
                    .children("由布組"),
                  h.div
                    .class(sx(aboutStyles.kanjiShine))
                    .attr("aria-hidden", "true")
                    .children("由布組"),
                  h.div
                    .class(sx(aboutStyles.kanjiDither))
                    .style({ backgroundSize: "48px 48px", imageRendering: "pixelated" })
                    .attr("aria-hidden", "true")
                    .children("由布組"),
                ),
            ),
        ),
        h.div
          .class(sx(aboutStyles.heroTextWrap))
          .children(h.h1.class(sx(aboutStyles.heroH1)).children(heroText)),
      ),
      h.div.class(sx(aboutStyles.logosSection)).children(logoGrid()),
      h.section
        .class(sx(aboutStyles.whatSection))
        .children(
          h.div
            .class(sx(aboutStyles.rowsWrap))
            .children(
              whatRows.flatMap((row, index) => [
                h.div.class(sx(aboutStyles.hairline)),
                whatRow(row, index === 0),
              ]),
            ),
        ),
      h.section
        .class(sx(aboutStyles.clientsSection))
        .attr("aria-label", "Selected clients")
        .children(
          h.div
            .class(sx(aboutStyles.clientsGrid))
            .children(
              clients.map((client) =>
                h.div
                  .class(sx(aboutStyles.clientLogo))
                  .children(
                    h.div.class(sx(markStyles[client.mark])),
                    h.span
                      .class(sx(aboutStyles.clientName, toneStyles[client.tone]))
                      .children(client.name),
                  ),
              ),
            ),
        ),
      h.a
        .class(sx(aboutStyles.footer))
        .attr("href", "/")
        .attr("aria-label", "Yufugumi 由布組 home")
        .children(
          h.div
            .class(sx(styles.wordmark))
            .children("YUFUGUMI ", h.span.class(sx(styles.kanji)).children("由布組")),
        ),
    );
  },
});
