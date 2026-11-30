import { Component } from "@effect/ui";
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing";
import { Locator } from "@effect/ui/testing";
import { Effect } from "effect";
import { expect, test } from "vitest";

import { App, SetDocumentLang } from "../App";
import { stringsdict, t, type Locale } from "../i18n/stringsdict";
import { Exam, ExamMessage, GradeExam, Home, RejectExam } from "../main";
import { AppRoute } from "../routes";
import {
  IssueReceipt,
  Passport,
  PassportMessage,
  RejectApplication,
} from "../passport/PassportPage";

const fields: ReadonlyArray<readonly [string, string]> = [
  ["NAME", "Ada Lovelace"],
  ["DATE OF BIRTH", "1815-12-10"],
  ["PLACE OF BIRTH", "London"],
  ["NATIONALITY", "Analytical"],
  ["EMAIL", "ada@example.org"],
  ["AFFILIATION", "Yufugumi"],
];

test("Home renders the English heading and manifesto", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(Home, { locale: "en" });
      scene
        .expect(Locator.text("ABOUT US"))
        .toExist()
        .expect(Locator.text(t("en", "ticker")))
        .toExist()
        .expect(Locator.text(t("en", "aboutLead")))
        .toExist()
        .expect(Locator.text(t("en", "divisionHyperstition")))
        .toExist();
    }).pipe(Effect.scoped),
  );
});

test("locale prop changes rendered copy without a reload", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const en = yield* HtmlScene.make(Home, { locale: "en" });
      en.expect(Locator.text(t("en", "aboutSection")))
        .toExist()
        .expect(Locator.text(t("ja", "aboutSection")))
        .toBeAbsent();
      const ja = yield* HtmlScene.make(Home, { locale: "ja" });
      ja.expect(Locator.text(t("ja", "aboutSection")))
        .toExist()
        .expect(Locator.text(t("ja", "ticker")))
        .toExist();
    }).pipe(Effect.scoped),
  );
});

test("language selector changes copy and records the document language", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(App, {
        route: AppRoute.Home(),
        locale: "en",
      });
      scene.expect(Locator.text(t("en", "language"))).toExist();
      for (const code of ["EN", "JA", "KO", "ZH-H", "ZH-T"]) {
        scene.expect(HtmlLocator.role("button", { name: code })).toExist();
      }
      scene
        .click(HtmlLocator.role("button", { name: "JA" }))
        .expectExact(SetDocumentLang.make({ locale: "ja" }))
        .resolve(SetDocumentLang, Component.noop)
        .expect(Locator.text(t("ja", "language")))
        .toExist()
        .expect(Locator.text(t("en", "language")))
        .toBeAbsent();
    }).pipe(Effect.scoped),
  );
});

test("every locale provides every string", () => {
  const english = Object.keys(stringsdict.en).sort();
  for (const locale of Object.keys(stringsdict) as ReadonlyArray<Locale>) {
    expect(Object.keys(stringsdict[locale]).sort()).toEqual(english);
    for (const value of Object.values(stringsdict[locale])) {
      expect(value.length).toBeGreaterThan(0);
    }
  }
});

test("passport issues a receipt after a valid application", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(Passport, { locale: "en" });
      let cursor = scene;
      for (const [label, value] of fields) {
        const input = HtmlLocator.role("textbox", { name: label });
        cursor = cursor.type(input, value).expect(input).toHaveValue(value);
      }
      cursor
        .click(HtmlLocator.role("button", { name: t("en", "submitApplication") }))
        .expectExact(
          IssueReceipt.make({
            name: "Ada Lovelace",
            birthDate: "1815-12-10",
            birthPlace: "London",
            nationality: "Analytical",
            email: "ada@example.org",
            affiliation: "Yufugumi",
          }),
        )
        .resolve(IssueReceipt, PassportMessage.Accepted({ number: "NYAA-TEST" }))
        .expect(Locator.text(`${t("en", "receipt")} NYAA-TEST`))
        .toExist();
    }).pipe(Effect.scoped),
  );
});

test("passport rejects an incomplete application", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(Passport, { locale: "en" });
      scene
        .click(HtmlLocator.role("button", { name: t("en", "submitApplication") }))
        .expectExact(RejectApplication.make({ message: "invalid" }))
        .resolve(RejectApplication, PassportMessage.Rejected({ message: "invalid" }))
        .expect(Locator.text(t("en", "passportError")))
        .toExist();
    }).pipe(Effect.scoped),
  );
});

test("exam admits a candidate with two correct answers", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(Exam, { locale: "en" });
      scene
        .click(HtmlLocator.role("button", { name: t("en", "q1b") }))
        .expect(Locator.text(t("en", "q1")))
        .toExist()
        .click(HtmlLocator.role("button", { name: t("en", "q2b") }))
        .expect(Locator.text(t("en", "q2")))
        .toExist()
        .click(HtmlLocator.role("button", { name: t("en", "q3a") }))
        .expect(Locator.text(t("en", "q3")))
        .toExist()
        .click(HtmlLocator.role("button", { name: t("en", "submitExam") }))
        .expectExact(GradeExam.make({ passed: true }))
        .resolve(GradeExam, ExamMessage.Graded({ passed: true }))
        .expect(Locator.text(t("en", "admitted")))
        .toExist();
    }).pipe(Effect.scoped),
  );
});

test("exam rejects an unanswered examination", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(Exam, { locale: "en" });
      scene
        .click(HtmlLocator.role("button", { name: t("en", "submitExam") }))
        .expectExact(RejectExam.make({ message: "incomplete" }))
        .resolve(RejectExam, ExamMessage.Rejected({ message: "incomplete" }))
        .expect(Locator.text(t("en", "examRejected")))
        .toExist();
    }).pipe(Effect.scoped),
  );
});
