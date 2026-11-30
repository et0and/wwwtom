import { Command, Head, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Effect, Schema } from "effect";

import { Locale, t } from "./i18n/stringsdict";
import { AppRoute } from "./routes";
import { styles, sx } from "./styles.stylex";

export const Home = Html.component({
  name: "Home",
  props: Schema.Struct({ locale: Locale }),
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  head: ({ props }) => [Head.title(t(props.locale, "brand"))],
  view: (h) => {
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
                  h.div.class(sx(styles.brand)).children(t(locale, "brand")),
                  h.div.class(sx(styles.subbrand)).children(t(locale, "subbrand")),
                ),
              h.td.class(sx(styles.seal)).children("○□△"),
            ),
            h.tr.children(
              h.td.class(sx(styles.ticker)).attr("colspan", "2").children(t(locale, "ticker")),
            ),
          ),
        ),

      h.div.class(sx(styles.stripe)),

      h.section.children(
        h.table
          .class(sx(styles.table))
          .children(
            h.tbody.children(
              h.tr.children(h.th.class(sx(styles.label)).children(t(locale, "aboutSection"))),
              h.tr.children(
                h.td
                  .class(sx(styles.cell))
                  .children(
                    h.p.class(sx(styles.lead)).children(t(locale, "aboutLead")),
                    h.p.class(sx(styles.paragraph)).children(t(locale, "aboutParagraph")),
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
              h.tr.children(h.th.class(sx(styles.label)).children(t(locale, "missionSection"))),
              h.tr.children(
                h.td
                  .class(sx(styles.cell))
                  .children(
                    h.p.class(sx(styles.lead)).children(t(locale, "missionLead")),
                    h.p.class(sx(styles.paragraph)).children(t(locale, "missionParagraph")),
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
              h.tr.children(h.th.class(sx(styles.label)).children(t(locale, "statusSection"))),
              h.tr.children(h.td.class(sx(styles.cell)).children(t(locale, "statusBody"))),
            ),
          ),
      ),

      h.section.children(
        h.table
          .class(sx(styles.table))
          .children(
            h.tbody.children(
              h.tr.children(h.th.class(sx(styles.label)).children(t(locale, "simulacraSection"))),
              h.tr.children(h.td.class(sx(styles.cell)).children(t(locale, "simulacraBody"))),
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
                  .children(t(locale, "divisionsSection")),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children(t(locale, "divisionManga")),
                h.td
                  .class(sx(styles.cell))
                  .children(
                    h.a
                      .class(sx(styles.link))
                      .attr("href", AppRoute.print(AppRoute.MangaIndex()))
                      .children(t(locale, "enterArchive")),
                  ),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children(t(locale, "divisionAuthority")),
                h.td
                  .class(sx(styles.cell))
                  .children(
                    h.a
                      .class(sx(styles.link))
                      .attr("href", AppRoute.print(AppRoute.Passport()))
                      .children(t(locale, "applyPassport")),
                  ),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children(t(locale, "divisionNetwork")),
                h.td.class(sx(styles.cell)).children(t(locale, "divisionNetwork")),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children(t(locale, "divisionExam")),
                h.td
                  .class(sx(styles.cell))
                  .children(
                    h.a
                      .class(sx(styles.link))
                      .attr("href", AppRoute.print(AppRoute.Exam()))
                      .children(t(locale, "openExam")),
                  ),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children(t(locale, "divisionLiterature")),
                h.td.class(sx(styles.cell)).children(t(locale, "divisionLiteratureBody")),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children(t(locale, "divisionIdentity")),
                h.td.class(sx(styles.cell)).children(t(locale, "divisionIdentityBody")),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children(t(locale, "divisionAcceleration")),
                h.td.class(sx(styles.cell)).children(t(locale, "accelerationBody")),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children(t(locale, "divisionHyperstition")),
                h.td.class(sx(styles.cell)).children(t(locale, "hyperstitionBody")),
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
                  .children(t(locale, "publicationsSection")),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children("2026"),
                h.td.class(sx(styles.cell)).children(t(locale, "publication1")),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children("2024"),
                h.td.class(sx(styles.cell)).children(t(locale, "publication2")),
              ),
              h.tr.children(
                h.th.class(sx(styles.subhead)).children("2021"),
                h.td.class(sx(styles.cell)).children(t(locale, "publication3")),
              ),
            ),
          ),
      ),

      h.div.class(sx(styles.stripe)),

      h.table
        .class(sx(styles.table))
        .children(
          h.tbody.children(
            h.tr.children(h.th.class(sx(styles.label)).children(t(locale, "contactSection"))),
            h.tr.children(
              h.td
                .class(sx(styles.cell))
                .children(
                  h.p.class(sx(styles.note)).children(t(locale, "contactEmail")),
                  h.p.class(sx(styles.note)).children(t(locale, "contactNote")),
                ),
            ),
          ),
        ),
    );
  },
});

export const ExamDraft = Schema.Struct({
  q1: Schema.String,
  q2: Schema.String,
  q3: Schema.String,
});

export const ExamMessage = UiSchema.TaggedEnum({
  Chose: { question: Schema.String, answer: Schema.String },
  Submitted: {},
  Graded: { passed: Schema.Boolean },
  Rejected: { message: Schema.String },
});

export const GradeExam = Command.make(
  "GradeExam",
  { args: { passed: Schema.Boolean } },
  ({ passed }) => Effect.succeed(ExamMessage.Graded({ passed })),
);

export const RejectExam = Command.make(
  "RejectExam",
  { args: { message: Schema.String } },
  ({ message }) => Effect.succeed(ExamMessage.Rejected({ message })),
);

export const Exam = Html.component({
  name: "Exam",
  props: Schema.Struct({ locale: Locale }),
  model: Schema.Struct({
    q1: Schema.String,
    q2: Schema.String,
    q3: Schema.String,
    result: Schema.NullOr(Schema.Boolean),
    error: Schema.NullOr(Schema.String),
  }),
  message: ExamMessage,
}).make({
  init: () => ({ q1: "", q2: "", q3: "", result: null, error: null }),
  update: {
    Chose: ($, { question, answer }) => ({ ...$.model, [question]: answer }),
    Submitted: ($) => {
      const draft = { q1: $.model.q1, q2: $.model.q2, q3: $.model.q3 };
      if (!Schema.is(ExamDraft)(draft) || Object.values(draft).some((answer) => answer === "")) {
        return $.run(RejectExam.make({ message: "incomplete" }));
      }
      const score =
        (draft.q1 === "b" ? 1 : 0) + (draft.q2 === "b" ? 1 : 0) + (draft.q3 === "b" ? 1 : 0);
      return $.run(GradeExam.make({ passed: score >= 2 }));
    },
    Graded: ($, { passed }) => ({ ...$.model, result: passed, error: null }),
    Rejected: ($, { message }) => ({ ...$.model, result: null, error: message }),
  },
  head: ({ props }) => [Head.title(t(props.locale, "examTitle"))],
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
                  h.div.class(sx(styles.brandSmall)).children(t(locale, "divisionExam")),
                  h.div.class(sx(styles.subbrand)).children(t(locale, "examTitle")),
                ),
              h.td.class(sx(styles.seal)).children("△"),
            ),
          ),
        ),
      h.table.class(sx(styles.table)).children(
        h.tbody.children(
          h.tr.children(h.th.class(sx(styles.label)).children(t(locale, "examTitle"))),
          h.tr.children(
            h.th.class(sx(styles.subhead)).children(t(locale, "q1")),
            h.td.class(sx(styles.cell)).children(
              h.div.class(sx(styles.controls)).children(
                h.button
                  .class(sx(styles.button))
                  .on("click", ExamMessage.Chose({ question: "q1", answer: "a" }))
                  .children(t(locale, "q1a")),
                h.button
                  .class(sx(styles.button))
                  .on("click", ExamMessage.Chose({ question: "q1", answer: "b" }))
                  .children(t(locale, "q1b")),
                h.button
                  .class(sx(styles.button))
                  .on("click", ExamMessage.Chose({ question: "q1", answer: "c" }))
                  .children(t(locale, "q1c")),
              ),
            ),
          ),
          h.tr.children(
            h.th.class(sx(styles.subhead)).children(t(locale, "q2")),
            h.td.class(sx(styles.cell)).children(
              h.div.class(sx(styles.controls)).children(
                h.button
                  .class(sx(styles.button))
                  .on("click", ExamMessage.Chose({ question: "q2", answer: "a" }))
                  .children(t(locale, "q2a")),
                h.button
                  .class(sx(styles.button))
                  .on("click", ExamMessage.Chose({ question: "q2", answer: "b" }))
                  .children(t(locale, "q2b")),
                h.button
                  .class(sx(styles.button))
                  .on("click", ExamMessage.Chose({ question: "q2", answer: "c" }))
                  .children(t(locale, "q2c")),
              ),
            ),
          ),
          h.tr.children(
            h.th.class(sx(styles.subhead)).children(t(locale, "q3")),
            h.td.class(sx(styles.cell)).children(
              h.div.class(sx(styles.controls)).children(
                h.button
                  .class(sx(styles.button))
                  .on("click", ExamMessage.Chose({ question: "q3", answer: "a" }))
                  .children(t(locale, "q3a")),
                h.button
                  .class(sx(styles.button))
                  .on("click", ExamMessage.Chose({ question: "q3", answer: "b" }))
                  .children(t(locale, "q3b")),
                h.button
                  .class(sx(styles.button))
                  .on("click", ExamMessage.Chose({ question: "q3", answer: "c" }))
                  .children(t(locale, "q3c")),
              ),
            ),
          ),
          h.tr.children(
            h.td
              .class(sx(styles.cell))
              .attr("colspan", "2")
              .children(
                h.button
                  .class(sx(styles.button))
                  .on("click", ExamMessage.Submitted())
                  .children(t(locale, "submitExam")),
              ),
          ),
          model.result !== null &&
            h.tr.children(
              h.td
                .class(sx(styles.cell))
                .attr("colspan", "2")
                .children(t(locale, model.result ? "admitted" : "notAdmitted")),
            ),
          model.error !== null &&
            h.tr.children(
              h.td.class(sx(styles.cell)).attr("colspan", "2").children(t(locale, "examRejected")),
            ),
        ),
      ),
      h.table
        .class(sx(styles.table))
        .children(
          h.tbody.children(
            h.tr.children(
              h.th.class(sx(styles.subhead)).children(t(locale, "divisionAuthority")),
              h.td
                .class(sx(styles.cell))
                .children(
                  h.a
                    .class(sx(styles.link))
                    .attr("href", AppRoute.print(AppRoute.Passport()))
                    .children(t(locale, "applyPassport")),
                ),
            ),
          ),
        ),
    );
  },
});
