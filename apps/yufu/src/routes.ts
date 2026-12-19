import { Route } from "@effect/ui";

export const AppRoute = Route.union({
  Index: Route.make("/"),
  Shader: Route.make("/shader"),
  NotFound: Route.make("/*"),
});
