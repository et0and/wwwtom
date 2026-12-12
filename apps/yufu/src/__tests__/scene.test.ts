import { HtmlScene } from "@effect/ui/html/testing";
import { Locator } from "@effect/ui/testing";
import { Effect } from "effect";
import { test } from "vitest";

import { YufuPage } from "../main";

test("renders the about heading", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(YufuPage, {});
      scene.expect(Locator.text("About")).toExist();
    }).pipe(Effect.scoped),
  );
});
