import { HtmlScene } from "@effect/ui/html/testing";
import { Locator } from "@effect/ui/testing";
import { Effect } from "effect";
import { test } from "vitest";

import { RevokeOnUnmount, ShaderPage } from "../pages/ShaderPage";
import { defaultsFor, presetById } from "../shader/presets";
import { RenderShader } from "../shader/RenderShader";

test("renders the editor and starts the shader mount", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(ShaderPage, {});
      scene.expect(Locator.text("Save PNG")).toExist();

      const ripple = presetById("ripple");
      scene.expectMount(RevokeOnUnmount({ urls: [] }));
      scene.expectMount(
        RenderShader({
          source: ripple.source,
          imageUrl: null,
          animate: true,
          values: defaultsFor("ripple"),
        }),
      );
    }).pipe(Effect.scoped),
  );
});
