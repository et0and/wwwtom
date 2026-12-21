import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Readable } from "node:stream";
import adapterWorker from "@tom/adapter";
import type { CloudflareEnv } from "@tom/utils/config";

const PORT = Number(process.env.ADAPTER_PORT ?? 8788);
const SIMULATOR_URL = process.env.SIMULATOR_URL ?? "http://127.0.0.1:8789";

const env: CloudflareEnv = {
  NODE_ENV: "production",
  ADAPTER_URL: `http://127.0.0.1:${PORT}`,
  GUESTBOOK_RETURN_URL: "http://127.0.0.1:3000/guestbook",
  API_URL: SIMULATOR_URL,
  INTERNAL_API_TOKEN: "e2e",
  ARENA_API_URL: SIMULATOR_URL,
  SIMULATOR_URL,
  TELEGRAM_BOT_TOKEN: "e2e",
  TELEGRAM_CHAT_ID: "e2e",
};

const fromNodeRequest = (req: IncomingMessage): Request => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${PORT}`);
  const init: RequestInit & { duplex: "half" } = {
    method: req.method,
    headers: req.headers as HeadersInit,
    body:
      req.method === "GET" || req.method === "HEAD" ? undefined : (Readable.toWeb(req) as BodyInit),
    duplex: "half",
  };
  return new Request(url, init);
};

const writeResponse = async (res: ServerResponse, response: Response) => {
  const headers: Record<string, string> = {};
  for (const [key, value] of response.headers.entries()) {
    headers[key] = key === "set-cookie" && headers[key] ? `${headers[key]}\n${value}` : value;
  }
  res.writeHead(response.status, headers);
  res.end(Buffer.from(await response.arrayBuffer()));
};

createServer((req, res) => {
  Promise.resolve(adapterWorker.fetch(fromNodeRequest(req), env))
    .then((response) => writeResponse(res, response))
    .catch((cause: unknown) => {
      console.error("Adapter harness error", cause);
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Adapter harness error" }));
    });
}).listen(PORT, () => {
  console.log(`Adapter (fixture mode) listening on http://127.0.0.1:${PORT}`);
  console.log(`  upstreams → ${SIMULATOR_URL} (x-use-simulator enabled)`);
});
