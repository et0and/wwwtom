import { Router } from "@effect/ui";
import { DevTools } from "@effect/ui-devtools";
import { BrowserHost, BrowserRouter } from "@effect/ui/html";
import { Effect, Layer } from "effect";

import { App } from "./App";
import { SessionLayer } from "./auth/session";
import { type Locale } from "./i18n/stringsdict";
import { MangaManifestLayer } from "./manga/manifest";
import { AppRoute } from "./routes";

const root = document.getElementById("root");

if (root === null) {
  throw new Error("Yufu: #root element is missing");
}

const initialLocale = (): Locale => {
  const language = navigator.language.toLowerCase();
  if (language.startsWith("ja")) return "ja";
  if (language.startsWith("ko")) return "ko";
  if (
    language.startsWith("zh-hant") ||
    language === "zh-tw" ||
    language === "zh-hk" ||
    language === "zh-mo"
  ) {
    return "zh-Hant";
  }
  if (language.startsWith("zh")) return "zh-Hans";
  return "en";
};

const props = Router.props(AppRoute).pipe(
  Effect.map(({ route }) => ({ route, locale: initialLocale() })),
);

const Main = BrowserHost.mount(App, props, root).pipe(
  Layer.provide([
    BrowserRouter.layerHash({ routes: AppRoute }),
    SessionLayer,
    MangaManifestLayer,
    DevTools.layer({ position: "BottomRight" }),
  ]),
);

Layer.launch(Main).pipe(Effect.runFork);
