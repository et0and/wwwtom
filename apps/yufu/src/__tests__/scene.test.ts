import { HtmlScene } from "@effect/ui/html/testing";
import { Locator } from "@effect/ui/testing";
import { Effect } from "effect";
import { test } from "vitest";

import { HomePage } from "../pages/HomePage";

test("renders the die image", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(HomePage, {});
      scene.expect(Locator.attr("alt", "Micrograph of a silicon die")).toExist();
    }).pipe(Effect.scoped),
  );
});
