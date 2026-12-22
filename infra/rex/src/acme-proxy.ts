import type { NetConnection, NetConnectionEvents } from "unkernel/web";

export const ACME_API_HOST = "acme-v02.api.letsencrypt.org";
export const ACME_API_ORIGIN = `https://${ACME_API_HOST}`;
export const ACME_PROXY_HOST = "192.0.2.1";
export const ACME_PROXY_PORT = 80;

const MAX_HEADER_BYTES = 32_768;
// Keep one complete request well under unkernel's 256 KiB TCP receive window,
// so backpressure from `buffered` cannot stall an incomplete request body.
const MAX_BODY_BYTES = 64 * 1024;
const FETCH_TIMEOUT_MS = 30_000;
const DROP_REQUEST_HEADERS = new Set([
  "accept-encoding",
  "connection",
  "content-length",
  "host",
  "keep-alive",
  "proxy-connection",
  "te",
  "transfer-encoding",
  "upgrade",
]);
const DROP_RESPONSE_HEADERS = new Set([
  "connection",
  "content-encoding",
  "content-length",
  "keep-alive",
  "proxy-connection",
  "te",
  "transfer-encoding",
  "upgrade",
]);

interface HttpRequest {
  readonly method: string;
  readonly path: string;
  readonly headers: ReadonlyArray<readonly [string, string]>;
  readonly body: Uint8Array;
  readonly isClose: boolean;
}

type ParsedRequest =
  | { readonly type: "incomplete" }
  | { readonly type: "invalid"; readonly status: number }
  | { readonly type: "request"; readonly request: HttpRequest; readonly consumed: number };

const findHeaderEnd = (buffer: Uint8Array): number => {
  for (const [index, byte] of buffer.entries()) {
    if (
      byte === 13 &&
      buffer[index + 1] === 10 &&
      buffer[index + 2] === 13 &&
      buffer[index + 3] === 10
    ) {
      return index;
    }
  }
  return -1;
};

interface RequestLine {
  readonly method: string;
  readonly path: string;
  readonly version: string;
}

const parseRequestLine = (line: string | undefined): RequestLine | undefined => {
  const [method, path, version, ...rest] = (line ?? "").split(" ");
  if (
    rest.length > 0 ||
    method === undefined ||
    path === undefined ||
    version === undefined ||
    !/^HTTP\/1\.[01]$/.test(version) ||
    !path.startsWith("/")
  ) {
    return undefined;
  }
  return { method, path, version };
};

const parseRequestHeaders = (
  lines: ReadonlyArray<string>,
): Array<readonly [string, string]> | undefined => {
  const headers: Array<readonly [string, string]> = [];
  for (const line of lines) {
    const colon = line.indexOf(":");
    if (colon <= 0) return undefined;
    headers.push([line.slice(0, colon).trim().toLowerCase(), line.slice(colon + 1).trim()]);
  }
  return headers;
};

const parseRequest = (buffer: Uint8Array): ParsedRequest => {
  const headerEnd = findHeaderEnd(buffer);
  if (headerEnd === -1) {
    return buffer.length > MAX_HEADER_BYTES
      ? { type: "invalid", status: 431 }
      : { type: "incomplete" };
  }
  if (headerEnd + 4 > MAX_HEADER_BYTES) return { type: "invalid", status: 431 };
  const lines = new TextDecoder().decode(buffer.subarray(0, headerEnd)).split("\r\n");
  const requestLine = parseRequestLine(lines[0]);
  const headers = requestLine === undefined ? undefined : parseRequestHeaders(lines.slice(1));
  if (requestLine === undefined || headers === undefined) {
    return { type: "invalid", status: 400 };
  }
  if (headers.some(([name]) => name === "expect")) {
    return { type: "invalid", status: 417 };
  }
  if (headers.some(([name]) => name === "transfer-encoding")) {
    return { type: "invalid", status: 400 };
  }
  const lengthHeader = headers.find(([name]) => name === "content-length")?.[1] ?? "0";
  if (!/^\d+$/.test(lengthHeader)) return { type: "invalid", status: 400 };
  const contentLength = Number(lengthHeader);
  if (contentLength > MAX_BODY_BYTES) return { type: "invalid", status: 413 };
  const bodyStart = headerEnd + 4;
  if (buffer.length < bodyStart + contentLength) return { type: "incomplete" };
  const connection = headers.find(([name]) => name === "connection")?.[1] ?? "";
  return {
    type: "request",
    request: {
      method: requestLine.method,
      path: requestLine.path,
      headers,
      body: buffer.slice(bodyStart, bodyStart + contentLength),
      isClose:
        requestLine.version === "HTTP/1.0"
          ? !/\bkeep-alive\b/i.test(connection)
          : /\bclose\b/i.test(connection),
    },
    consumed: bodyStart + contentLength,
  };
};

const invalidStatusText = (status: number): string => {
  if (status === 413) return "Payload Too Large";
  if (status === 417) return "Expectation Failed";
  if (status === 431) return "Request Header Fields Too Large";
  return "Bad Request";
};

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

const responseHead = (
  status: number,
  statusText: string,
  headers: ReadonlyArray<readonly [string, string]>,
  contentLength: number,
  isClose: boolean,
): string => {
  const lines = [`HTTP/1.1 ${status} ${statusText}`];
  for (const [name, value] of headers) lines.push(`${name}: ${value}`);
  lines.push(`Content-Length: ${contentLength}`);
  lines.push(`Connection: ${isClose ? "close" : "keep-alive"}`);
  return `${lines.join("\r\n")}\r\n\r\n`;
};

export class AcmeProxyConnection implements NetConnection {
  private readonly origin: string;
  private readonly events: NetConnectionEvents;
  private readonly fetchImpl: typeof fetch;
  private buffer = new Uint8Array(0);
  private output: Uint8Array[] = [];
  private isPaused = false;
  private isBusy = false;
  private isClosed = false;
  private isClosePending = false;
  private isGuestEnded = false;
  private abort: AbortController | undefined;

  constructor(origin: string, events: NetConnectionEvents, fetchImpl: typeof fetch = fetch) {
    this.origin = origin;
    this.events = events;
    this.fetchImpl = fetchImpl;
    queueMicrotask(() => {
      if (!this.isClosed) this.events.onConnect();
    });
  }

  get buffered(): number {
    return this.buffer.byteLength;
  }

  write(data: Uint8Array): void {
    if (this.isClosed) return;
    const next = new Uint8Array(this.buffer.length + data.length);
    next.set(this.buffer);
    next.set(data, this.buffer.length);
    this.buffer = next;
    void this.pump();
  }

  end(): void {
    if (this.isClosed) return;
    this.isGuestEnded = true;
    void this.pump();
  }

  destroy(): void {
    this.isClosePending = false;
    this.isClosed = true;
    this.abort?.abort();
    this.abort = undefined;
    this.buffer = new Uint8Array(0);
    this.output.length = 0;
  }

  pause(): void {
    this.isPaused = true;
  }

  resume(): void {
    this.isPaused = false;
    this.flush();
    if (this.isClosePending) this.emitClose();
  }

  private async pump(): Promise<void> {
    if (this.isBusy || this.isClosed) return;
    this.isBusy = true;
    try {
      for (;;) {
        if (this.isClosed) return;
        const parsed = parseRequest(this.buffer);
        if (parsed.type === "incomplete") break;
        if (parsed.type === "invalid") {
          this.sendSimple(parsed.status, invalidStatusText(parsed.status));
          this.close();
          return;
        }
        this.buffer = this.buffer.slice(parsed.consumed);
        if (parsed.consumed > 0) this.events.onDrain();
        const shouldClose = await this.forward(parsed.request);
        if (shouldClose) {
          this.close();
          return;
        }
        if (this.isGuestEnded && this.buffer.length === 0) {
          this.close();
          return;
        }
      }
      if (this.isGuestEnded) this.close();
    } finally {
      this.isBusy = false;
    }
  }

  private async forward(request: HttpRequest): Promise<boolean> {
    const controller = new AbortController();
    this.abort = controller;
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const headers = new Headers();
      for (const [name, value] of request.headers) {
        if (!DROP_REQUEST_HEADERS.has(name)) headers.append(name, value);
      }
      const init: RequestInit = { method: request.method, headers, signal: controller.signal };
      if (request.body.length > 0) init.body = request.body.slice().buffer;
      const doFetch = this.fetchImpl;
      const response = await doFetch(`${this.origin}${request.path}`, init);
      const body =
        request.method === "HEAD"
          ? new Uint8Array(0)
          : new Uint8Array(await response.arrayBuffer());
      const responseHeaders: Array<readonly [string, string]> = [];
      response.headers.forEach((value, name) => {
        if (!DROP_RESPONSE_HEADERS.has(name.toLowerCase())) responseHeaders.push([name, value]);
      });
      this.enqueue(
        encode(
          responseHead(
            response.status,
            response.statusText || "OK",
            responseHeaders,
            body.length,
            request.isClose,
          ),
        ),
      );
      if (body.length > 0) this.enqueue(body);
      return request.isClose;
    } catch (cause) {
      if (!this.isClosed) {
        console.error(
          "rex acme proxy fetch failed",
          cause instanceof Error ? cause.message : cause,
        );
        this.sendSimple(502, "Bad Gateway");
      }
      return true;
    } finally {
      clearTimeout(timeout);
      if (this.abort === controller) this.abort = undefined;
    }
  }

  private sendSimple(status: number, statusText: string): void {
    const body = encode(`${statusText}\n`);
    this.enqueue(encode(responseHead(status, statusText, [], body.length, true)));
    this.enqueue(body);
  }

  private enqueue(data: Uint8Array): void {
    if (this.isClosed) return;
    if (this.isPaused) {
      this.output.push(data);
      return;
    }
    this.events.onData(data);
  }

  private flush(): void {
    while (!this.isPaused && this.output.length > 0) {
      const chunk = this.output.shift();
      if (chunk !== undefined) this.events.onData(chunk);
    }
  }

  private close(): void {
    if (this.isClosed) return;
    this.isClosed = true;
    this.abort?.abort();
    this.abort = undefined;
    this.buffer = new Uint8Array(0);
    if (this.isPaused && this.output.length > 0) {
      this.isClosePending = true;
      return;
    }
    this.emitClose();
  }

  private emitClose(): void {
    this.isClosePending = false;
    this.output.length = 0;
    this.events.onEnd();
    this.events.onClose(null);
  }
}
