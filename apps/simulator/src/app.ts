import { Elysia } from "elysia";
import { internalArenaRoutes } from "@tom/api/arena";
import { arenaSimulator } from "./arena";
import { cmsSimulator } from "./cms";
import { guestbookSimulator } from "./guestbook";

/**
 * Fixture app shared by the dev server and the smoke test. It mounts the
 * api's real internal are.na routes, so the adapter talks to one upstream
 * in tests while the fixture data still comes from /v3.
 */
export const app = new Elysia({ name: "tom-simulator" })
  .use(arenaSimulator)
  .use(cmsSimulator)
  .use(guestbookSimulator)
  .use(internalArenaRoutes)
  .compile();
