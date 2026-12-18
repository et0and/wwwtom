import { HtmlScene } from "@effect/ui/html/testing";
import { Locator } from "@effect/ui/testing";
import { Effect } from "effect";
import { test } from "vitest";

import { AboutPage } from "../about";

test("renders the Yufugumi page", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(AboutPage, {});
      scene.expect(Locator.text("01 / Design")).toExist();
      scene.expect(Locator.text("Northstar")).toExist();
    }).pipe(Effect.scoped),
  );
});
