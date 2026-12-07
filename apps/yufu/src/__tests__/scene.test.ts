import { HtmlScene } from "@effect/ui/html/testing";
import { Locator } from "@effect/ui/testing";
import { Effect } from "effect";
import { test } from "vitest";

import { HomePage } from "../pages/HomePage";

test("renders the first quote", async () => {
  sessionStorage.clear();
  await Effect.runPromise(
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(HomePage, {});
      scene.expect(Locator.text("為せば成る")).toExist();
    }).pipe(Effect.scoped),
  );
});
