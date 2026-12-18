import { DevTools } from "@effect/ui-devtools";
import { BrowserHost } from "@effect/ui/html";
import { Effect, Layer } from "effect";

import { AboutPage } from "./about";

const root = document.getElementById("root");

if (root === null) {
  throw new Error("Yufu: #root element is missing");
}

const Mounted = BrowserHost.mount(AboutPage, {}, root);

// The devtools overlay is for local work only; the public site ships without
// it.
const Main = import.meta.env.DEV
  ? Mounted.pipe(Layer.provide(DevTools.layer({ position: "BottomRight" })))
  : Mounted;

Layer.launch(Main).pipe(Effect.runFork);
