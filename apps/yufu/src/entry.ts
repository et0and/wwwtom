import { Router } from "@effect/ui";
import { DevTools } from "@effect/ui-devtools";
import { BrowserHost, BrowserRouter } from "@effect/ui/html";
import { Effect, Layer } from "effect";

import { App } from "./main";
import { AppRoute } from "./routes";

const root = document.getElementById("root");

if (root === null) {
  throw new Error("Yufu: #root element is missing");
}

const Routed = BrowserHost.mount(App, Router.props(AppRoute), root).pipe(
  Layer.provide(BrowserRouter.layer({ routes: AppRoute })),
);

// The devtools overlay is for local work only; the public site ships without
// it.
const Main = import.meta.env.DEV
  ? Routed.pipe(Layer.provide(DevTools.layer({ position: "BottomRight" })))
  : Routed;

Layer.launch(Main).pipe(Effect.runFork);
