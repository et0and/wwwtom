import { Head } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { styles, sx } from "./styles.stylex";

export const Home = Html.component({
  name: "Home",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  head: () => [Head.title("CORPORATE SITE")],
  view: (h) =>
    h.main.class(sx(styles.root)).children(
      h.table
        .class(sx(styles.table))
        .children(
          h.tbody.children(
            h.tr.children(
              h.td
                .class(sx(styles.mastheadCell))
                .children(
                  h.div.class(sx(styles.brand)).children("YUFUGUMI HOLDINGS"),
                  h.div
                    .class(sx(styles.subbrand))
                    .children("百合組ホールディングス / CORPORATE SITE / EST. 2026"),
                ),
              h.td.class(sx(styles.seal)).children("YFH"),
            ),
            h.tr.children(
              h.td
                .class(sx(styles.ticker))
                .attr("colspan", "2")
                .children(
                  "WE ARE AN INSTITUTION. WE ARE A LIFESTYLE BRAND. WE ARE AN INVESTMENT FUND. WE ARE A MANIFESTO. WE WILL SAVE THE INTERNET.",
                ),
            ),
          ),
        ),

      h.div.class(sx(styles.stripe)),

      h.section.children(
        h.table
          .class(sx(styles.table))
          .children(
            h.tbody.children(
              h.tr.children(
                h.th.class(sx(styles.label)).children("ABOUT YUFUGUMI / 私たちについて"),
              ),
              h.tr.children(
                h.td
                  .class(sx(styles.cell))
                  .children(
                    h.p
                      .class(sx(styles.lead))
                      .children(
                        "We are an institution. We are a self-organization. We are a lifestyle brand. We are a master-planned community. We are an investment fund. We are an artist's colony. We are a crowdfunded video game. We are an autonomous smart contract. We are an independent record label. We are a community center for the digital village. We are a manifesto. We will save the internet.",
                      ),
                    h.p
                      .class(sx(styles.paragraph))
                      .children(
                        "Yufugumi Holdings is an art-industrial planetary conglomerate operating at the boundary between corporation and artwork. We hold positions in attention, infrastructure, and narrative. We are lawyered up. We are whitepilled. We are always online. Nothing we do can be cringe, except when it is, and then we do not care.",
                      ),
                  ),
              ),
            ),
          ),
      ),

      h.section.children(
        h.table
          .class(sx(styles.table))
          .children(
            h.tbody.children(
              h.tr.children(h.th.class(sx(styles.label)).children("CORPORATE MISSION / 企業使命")),
              h.tr.children(
                h.td
                  .class(sx(styles.cell))
                  .children(
                    h.p
                      .class(sx(styles.lead))
                      .children("OUR CORPORATE MISSION IS SAVING THE INTERNET."),
                    h.p
                      .class(sx(styles.paragraph))
                      .children(
                        "We are building YUFUNET, a social protocol inspired by the original vision of the internet pioneered in the 1970s that the world never got to experience. The new city is the timeline. The chatroom is the contemporary third place. Curation is creative expression. Intellectualism is a group sport. The future of memory and communication is realtime, multiplayer, hypertextual.",
                      ),
                  ),
              ),
            ),
          ),
      ),

      h.section.children(
        h.table
          .class(sx(styles.table))
          .children(
            h.tbody.children(
              h.tr.children(
                h.th.class(sx(styles.label)).attr("colspan", "2").children("DIVISIONS / 事業部"),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children("MANGA ARCHIVE / 漫画保管庫"),
                h.td
                  .class(sx(styles.cell))
                  .children(
                    h.a.class(sx(styles.link)).attr("href", "#/manga").children("ENTER ARCHIVE →"),
                  ),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children("YUFUNET / 百合ネット"),
                h.td.class(sx(styles.cell)).children("PROTOCOL UNDER CONSTRUCTION"),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children("CORPORATE LITERATURE / 企業文学"),
                h.td.class(sx(styles.cell)).children("MANIFESTOS, QUARTERLIES, MEMOS"),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children("IMAGE & IDENTITY / 画像と識別"),
                h.td.class(sx(styles.cell)).children("INTERNAL USE ONLY"),
              ),
            ),
          ),
      ),

      h.section.children(
        h.table
          .class(sx(styles.table))
          .children(
            h.tbody.children(
              h.tr.children(
                h.th
                  .class(sx(styles.label))
                  .attr("colspan", "2")
                  .children("RECENT PUBLICATIONS / 最近の出版物"),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children("2026"),
                h.td.class(sx(styles.cell)).children("EXIT THE TIMELINE / タイムラインからの退場"),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children("2024"),
                h.td.class(sx(styles.cell)).children("NOTES ON CORPORATE SPIRITUALITY"),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children("2021"),
                h.td.class(sx(styles.cell)).children("A NEW NET ART MANIFESTO"),
              ),
            ),
          ),
      ),

      h.div.class(sx(styles.stripe)),

      h.table
        .class(sx(styles.table))
        .children(
          h.tbody.children(
            h.tr.children(
              h.th.class(sx(styles.label)).children("CONTACT OUR OFFICES / お問い合わせ"),
            ),
            h.tr.children(
              h.td
                .class(sx(styles.cell))
                .children(
                  h.p.class(sx(styles.note)).children("CORPORATE@YUFUGUMI.EXAMPLE"),
                  h.p.class(sx(styles.note)).children("WE ARE ALWAYS ONLINE AND READY TO CHAT."),
                ),
            ),
            h.tr.children(h.td.class(sx(styles.cell)).children("EN / 日本語 / 한국어 / 中文")),
          ),
        ),
    ),
});
