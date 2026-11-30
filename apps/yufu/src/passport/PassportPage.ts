import { Command, Head, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Effect, Schema } from "effect";

import { Locale, t } from "../i18n/stringsdict";
import { AppRoute } from "../routes";
import { styles, sx } from "../styles.stylex";

export const PassportDraft = Schema.Struct({
  name: Schema.NonEmptyString,
  birthDate: Schema.NonEmptyString,
  birthPlace: Schema.NonEmptyString,
  nationality: Schema.NonEmptyString,
  email: Schema.NonEmptyString,
  affiliation: Schema.NonEmptyString,
});

export const PassportMessage = UiSchema.TaggedEnum({
  ChangedField: { field: Schema.String, value: Schema.String },
  Submitted: {},
  Accepted: { number: Schema.String },
  Rejected: { message: Schema.String },
});

export const IssueReceipt = Command.make("IssueReceipt", { args: PassportDraft }, () =>
  Effect.sync(() => `NYAA-${Date.now().toString(36)}`).pipe(
    Effect.map((number) => PassportMessage.Accepted({ number })),
  ),
);

export const RejectApplication = Command.make(
  "RejectApplication",
  { args: { message: Schema.String } },
  ({ message }) => Effect.succeed(PassportMessage.Rejected({ message })),
);

export const Passport = Html.component({
  name: "Passport",
  props: Schema.Struct({ locale: Locale }),
  model: Schema.Struct({
    name: Schema.String,
    birthDate: Schema.String,
    birthPlace: Schema.String,
    nationality: Schema.String,
    email: Schema.String,
    affiliation: Schema.String,
    receipt: Schema.NullOr(Schema.String),
    error: Schema.NullOr(Schema.String),
  }),
  message: PassportMessage,
}).make({
  init: () => ({
    name: "",
    birthDate: "",
    birthPlace: "",
    nationality: "",
    email: "",
    affiliation: "",
    receipt: null,
    error: null,
  }),
  update: {
    ChangedField: ($, { field, value }) => ({ ...$.model, [field]: value }),
    Submitted: ($) => {
      const draft = {
        name: $.model.name,
        birthDate: $.model.birthDate,
        birthPlace: $.model.birthPlace,
        nationality: $.model.nationality,
        email: $.model.email,
        affiliation: $.model.affiliation,
      };
      return Schema.is(PassportDraft)(draft) && draft.email.includes("@")
        ? $.run(IssueReceipt.make(draft))
        : $.run(RejectApplication.make({ message: "invalid" }));
    },
    Accepted: ($, { number }) => ({ ...$.model, receipt: number, error: null }),
    Rejected: ($, { message }) => ({ ...$.model, receipt: null, error: message }),
  },
  head: ({ props }) => [Head.title(t(props.locale, "passportTitle"))],
  view: (h, model) => {
    const locale: Locale = h.props.locale;
    return h.main.class(sx(styles.root)).children(
      h.table
        .class(sx(styles.table))
        .children(
          h.tbody.children(
            h.tr.children(
              h.td
                .class(sx(styles.mastheadCell))
                .children(
                  h.div.class(sx(styles.brandSmall)).children(t(locale, "divisionAuthority")),
                  h.div.class(sx(styles.subbrand)).children(t(locale, "passportTitle")),
                ),
              h.td.class(sx(styles.seal)).children("NY"),
            ),
          ),
        ),
      h.div.class(sx(styles.stripe)),
      h.table
        .class(sx(styles.table))
        .children(
          h.tbody.children(
            h.tr.children(h.th.class(sx(styles.label)).children(t(locale, "passportTitle"))),
            h.tr.children(h.td.class(sx(styles.cell)).children(t(locale, "passportLead"))),
            h.tr.children(h.td.class(sx(styles.cell)).children(t(locale, "passportParagraph"))),
          ),
        ),
      h.table.class(sx(styles.table)).children(
        h.tbody.children(
          h.tr.children(
            h.th.class(sx(styles.subhead)).children(t(locale, "nameLabel")),
            h.td.class(sx(styles.cell)).children(
              h.input
                .class(sx(styles.input))
                .attr("type", "text")
                .attr("value", model.name)
                .attr("aria-label", t(locale, "nameLabel"))
                .on("input", ({ value }) => PassportMessage.ChangedField({ field: "name", value })),
            ),
          ),
          h.tr.children(
            h.th.class(sx(styles.subhead)).children(t(locale, "birthDateLabel")),
            h.td.class(sx(styles.cell)).children(
              h.input
                .class(sx(styles.input))
                .attr("type", "text")
                .attr("value", model.birthDate)
                .attr("aria-label", t(locale, "birthDateLabel"))
                .on("input", ({ value }) =>
                  PassportMessage.ChangedField({ field: "birthDate", value }),
                ),
            ),
          ),
          h.tr.children(
            h.th.class(sx(styles.subhead)).children(t(locale, "birthPlaceLabel")),
            h.td.class(sx(styles.cell)).children(
              h.input
                .class(sx(styles.input))
                .attr("type", "text")
                .attr("value", model.birthPlace)
                .attr("aria-label", t(locale, "birthPlaceLabel"))
                .on("input", ({ value }) =>
                  PassportMessage.ChangedField({ field: "birthPlace", value }),
                ),
            ),
          ),
          h.tr.children(
            h.th.class(sx(styles.subhead)).children(t(locale, "nationalityLabel")),
            h.td.class(sx(styles.cell)).children(
              h.input
                .class(sx(styles.input))
                .attr("type", "text")
                .attr("value", model.nationality)
                .attr("aria-label", t(locale, "nationalityLabel"))
                .on("input", ({ value }) =>
                  PassportMessage.ChangedField({ field: "nationality", value }),
                ),
            ),
          ),
          h.tr.children(
            h.th.class(sx(styles.subhead)).children(t(locale, "emailLabel")),
            h.td.class(sx(styles.cell)).children(
              h.input
                .class(sx(styles.input))
                .attr("type", "text")
                .attr("value", model.email)
                .attr("aria-label", t(locale, "emailLabel"))
                .on("input", ({ value }) =>
                  PassportMessage.ChangedField({ field: "email", value }),
                ),
            ),
          ),
          h.tr.children(
            h.th.class(sx(styles.subhead)).children(t(locale, "affiliationLabel")),
            h.td.class(sx(styles.cell)).children(
              h.input
                .class(sx(styles.input))
                .attr("type", "text")
                .attr("value", model.affiliation)
                .attr("aria-label", t(locale, "affiliationLabel"))
                .on("input", ({ value }) =>
                  PassportMessage.ChangedField({ field: "affiliation", value }),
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
                  .on("click", PassportMessage.Submitted())
                  .children(t(locale, "submitApplication")),
              ),
          ),
          model.receipt !== null &&
            h.tr.children(
              h.td
                .class(sx(styles.cell))
                .attr("colspan", "2")
                .children(`${t(locale, "receipt")} ${model.receipt}`),
            ),
          model.error !== null &&
            h.tr.children(
              h.td.class(sx(styles.cell)).attr("colspan", "2").children(t(locale, "passportError")),
            ),
        ),
      ),
      h.table
        .class(sx(styles.table))
        .children(
          h.tbody.children(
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
          ),
        ),
    );
  },
});
