import { treaty } from "@elysiajs/eden";
import type { Treaty } from "@elysiajs/eden";

type TreatyApp = Exclude<Parameters<typeof treaty>[0], string>;

/**
 * Eden revives every ISO timestamp into a `Date`. The wire schemas declare
 * those fields as strings and `@tom/utils/date` renders a `Date` as an empty
 * string, so a post card loses its date. Every client in this repo turns the
 * revival off: this factory is the one place that remembers why.
 */
export const makeTreatyClient = <const App extends TreatyApp, Head extends {} = {}>(
  domain: string,
  config: Treaty.Config<Head> = {},
): Treaty.Create<App, Head> => treaty<App, Head>(domain, { ...config, parseDate: false });
