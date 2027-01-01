import { Elysia } from "elysia";
import { proxyArchiveRoute } from "./proxy-archive";

export const archiveIntegration = new Elysia({ name: "archive" }).use(proxyArchiveRoute);
