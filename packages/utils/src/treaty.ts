import { treaty } from "@elysiajs/eden";
import type { Treaty } from "@elysiajs/eden";

type TreatyApp = Exclude<Parameters<typeof treaty>[0], string>;

export const makeTreatyClient = <const App extends TreatyApp, Head extends {} = {}>(
  domain: string,
  config: Treaty.Config<Head> = {},
): Treaty.Create<App, Head> => treaty<App, Head>(domain, { ...config, parseDate: false });
