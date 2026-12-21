import { Elysia } from "elysia";
import { internalArenaRoutes } from "@tom/api/arena";
import { arenaSimulator } from "./arena";
import { cmsSimulator } from "./cms";
import { guestbookSimulator } from "./guestbook";

export const app = new Elysia({ name: "tom-simulator" })
  .use(arenaSimulator)
  .use(cmsSimulator)
  .use(guestbookSimulator)
  .use(internalArenaRoutes)
  .compile();
