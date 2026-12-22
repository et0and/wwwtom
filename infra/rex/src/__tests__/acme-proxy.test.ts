import { describe, expect, it, vi } from "vitest";
import type { NetConnectionEvents } from "unkernel/web";
import { ACME_API_ORIGIN, AcmeProxyConnection } from "../acme-proxy.ts";

const makeEvents = () => {
  const state = {
    connected: false,
    ended: false,
    closed: false,
    error: null as Error | null,
    data: new Uint8Array(0),
    drains: 0,
  };
  const append = (chunk: Uint8Array) => {
    const next = new Uint8Array(state.data.length + chunk.length);
    next.set(state.data);
    next.set(chunk, state.data.length);
    state.data = next;
  };
  const events: NetConnectionEvents = {
    onConnect: () => {
      state.connected = true;
    },
    onData: append,
    onEnd: () => {
      state.ended = true;
    },
    onDrain: () => {
      state.drains += 1;
    },
    onClose: (error) => {
      state.closed = true;
      state.error = error;
    },
  };
  return { state, events };
};

const encoded = (text: string): Uint8Array => new TextEncoder().encode(text);
const decoded = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);

const flush = async (): Promise<void> => {
  for (let count = 0; count < 5; count += 1) await Promise.resolve();
};

describe("AcmeProxyConnection", () => {
  it("forwards GET requests and response headers", async () => {
    const { state, events } = makeEvents();
    const fetchImpl = vi.fn<typeof fetch>(
      async () =>
        new Response('{"newNonce":"https://example/new-nonce"}', {
          status: 200,
          statusText: "OK",
          headers: { "content-type": "application/json", "replay-nonce": "nonce-1" },
        }),
    );
    const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, fetchImpl);
    await flush();
    expect(state.connected).toBe(true);

    connection.write(encoded("GET /directory HTTP/1.1\r\nHost: acme\r\n\r\n"));
    await flush();

    expect(fetchImpl).toHaveBeenCalledWith(
      `${ACME_API_ORIGIN}/directory`,
      expect.objectContaining({ method: "GET" }),
    );
    const response = decoded(state.data);
    expect(response).toContain("HTTP/1.1 200 OK\r\n");
    expect(response).toContain("replay-nonce: nonce-1\r\n");
    expect(response).toContain('{"newNonce":"https://example/new-nonce"}');
  });

  it("forwards POST bodies split across writes and keeps the connection alive", async () => {
    const { state, events } = makeEvents();
    const fetchImpl = vi.fn<typeof fetch>(async (_url, init) => {
      const body = new TextDecoder().decode(init?.body as ArrayBuffer);
      return Response.json({ echoed: body }, { status: 201, statusText: "Created" });
    });
    const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, fetchImpl);
    await flush();

    connection.write(
      encoded(
        "POST /acme/new-order HTTP/1.1\r\nHost: acme\r\nContent-Type: application/jose+json\r\nContent-Length: 13\r\n\r\n",
      ),
    );
    connection.write(encoded('{"hello":"x"}'));
    await flush();

    const firstResponse = decoded(state.data);
    expect(firstResponse).toContain("HTTP/1.1 201 Created\r\n");
    expect(firstResponse).toContain('{"echoed":"{\\"hello\\":\\"x\\"}"}');
    expect(firstResponse).toContain("Connection: keep-alive");

    connection.write(encoded("GET /second HTTP/1.1\r\nHost: acme\r\n\r\n"));
    await flush();
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(decoded(state.data)).toContain("HTTP/1.1 201 Created");
    expect(state.closed).toBe(false);
  });

  it("closes after a client Connection: close request", async () => {
    const { state, events } = makeEvents();
    const fetchImpl = vi.fn<typeof fetch>(
      async () => new Response(null, { status: 204, statusText: "No Content" }),
    );
    const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, fetchImpl);
    await flush();
    connection.write(encoded("GET / HTTP/1.1\r\nHost: acme\r\nConnection: close\r\n\r\n"));
    await flush();
    expect(decoded(state.data)).toContain("HTTP/1.1 204 No Content\r\n");
    expect(decoded(state.data)).toContain("Connection: close\r\n");
    expect(state.ended).toBe(true);
    expect(state.closed).toBe(true);
    expect(state.error).toBeNull();
  });

  it("returns 502 when the upstream fetch fails", async () => {
    const { state, events } = makeEvents();
    const original = console.error;
    console.error = () => undefined;
    try {
      const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, async () => {
        throw new Error("offline");
      });
      await flush();
      connection.write(encoded("GET /directory HTTP/1.1\r\nHost: acme\r\n\r\n"));
      await flush();
      expect(decoded(state.data)).toContain("HTTP/1.1 502 Bad Gateway\r\n");
      expect(state.closed).toBe(true);
    } finally {
      console.error = original;
    }
  });

  it("rejects Expect requests without waiting for the body", async () => {
    const { state, events } = makeEvents();
    const fetchImpl = vi.fn<typeof fetch>();
    const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, fetchImpl);
    await flush();
    connection.write(
      encoded(
        "POST /acme/new-order HTTP/1.1\r\nHost: acme\r\nExpect: 100-continue\r\nContent-Length: 16\r\n\r\n",
      ),
    );
    await flush();
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(decoded(state.data)).toContain("HTTP/1.1 417 Expectation Failed\r\n");
    expect(state.closed).toBe(true);
  });

  it("reports buffered request bytes and drains them when forwarded", async () => {
    const { state, events } = makeEvents();
    const resolvers: Array<(response: Response) => void> = [];
    const fetchImpl = vi.fn<typeof fetch>(
      () =>
        new Promise<Response>((resolve) => {
          resolvers.push(resolve);
        }),
    );
    const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, fetchImpl);
    await flush();
    connection.write(encoded("GET /first HTTP/1.1\r\nHost: acme\r\n\r\n"));
    await flush();
    expect(connection.buffered).toBe(0);

    const second = encoded("GET /second HTTP/1.1\r\nHost: acme\r\n\r\n");
    connection.write(second);
    await flush();
    expect(connection.buffered).toBe(second.byteLength);
    const drainsBefore = state.drains;
    resolvers[0]?.(new Response("ok", { status: 200, statusText: "OK" }));
    await flush();
    expect(connection.buffered).toBe(0);
    expect(state.drains).toBe(drainsBefore + 1);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    resolvers[1]?.(new Response("ok", { status: 200, statusText: "OK" }));
    await flush();
    connection.destroy();
  });

  it("does not emit events after destroy", async () => {
    const { state, events } = makeEvents();
    const fetchImpl = vi.fn<typeof fetch>(() => new Promise<Response>(() => undefined));
    const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, fetchImpl);
    await flush();
    connection.write(encoded("GET / HTTP/1.1\r\nHost: acme\r\n\r\n"));
    await flush();
    connection.destroy();
    await flush();
    expect(state.ended).toBe(false);
    expect(state.closed).toBe(false);
    expect(state.error).toBeNull();
  });

  it("flushes queued responses before closing a paused connection", async () => {
    const { state, events } = makeEvents();
    let resolveFetch: ((response: Response) => void) | undefined;
    const fetchImpl = vi.fn<typeof fetch>(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, fetchImpl);
    await flush();
    connection.pause();
    connection.write(encoded("GET / HTTP/1.1\r\nHost: acme\r\nConnection: close\r\n\r\n"));
    await flush();
    resolveFetch?.(new Response("final", { status: 200, statusText: "OK" }));
    await flush();
    expect(decoded(state.data)).toBe("");
    expect(state.ended).toBe(false);
    expect(state.closed).toBe(false);
    connection.resume();
    await flush();
    expect(decoded(state.data)).toContain("HTTP/1.1 200 OK\r\n");
    expect(decoded(state.data)).toContain("final");
    expect(state.ended).toBe(true);
    expect(state.closed).toBe(true);
  });

  it("flushes queued error responses before closing a paused connection", async () => {
    const { state, events } = makeEvents();
    const original = console.error;
    console.error = () => undefined;
    try {
      const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, async () => {
        throw new Error("offline");
      });
      await flush();
      connection.pause();
      connection.write(encoded("GET / HTTP/1.1\r\nHost: acme\r\n\r\n"));
      await flush();
      expect(decoded(state.data)).toBe("");
      expect(state.closed).toBe(false);
      connection.resume();
      await flush();
      expect(decoded(state.data)).toContain("HTTP/1.1 502 Bad Gateway\r\n");
      expect(decoded(state.data)).toContain("Bad Gateway\n");
      expect(state.ended).toBe(true);
      expect(state.closed).toBe(true);
    } finally {
      console.error = original;
    }
  });

  it("applies the header limit identically across chunk splits", async () => {
    const makeHeader = (totalBytes: number): Uint8Array => {
      const prefix = "GET / HTTP/1.1\r\nX-Fill: ";
      const suffix = "\r\n\r\n";
      return encoded(`${prefix}${"a".repeat(totalBytes - prefix.length - suffix.length)}${suffix}`);
    };
    const exact = makeHeader(32_768);
    for (const splits of [[exact], [exact.slice(0, 10_000), exact.slice(10_000)]]) {
      const { state, events } = makeEvents();
      const fetchImpl = vi.fn<typeof fetch>(
        async () => new Response(null, { status: 204, statusText: "No Content" }),
      );
      const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, fetchImpl);
      await flush();
      for (const chunk of splits) connection.write(chunk);
      await flush();
      expect(fetchImpl).toHaveBeenCalledTimes(1);
      expect(decoded(state.data)).toContain("HTTP/1.1 204 No Content\r\n");
    }
    const over = makeHeader(32_769);
    for (const splits of [[over], [over.slice(0, 10_000), over.slice(10_000)]]) {
      const { state, events } = makeEvents();
      const fetchImpl = vi.fn<typeof fetch>();
      const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, fetchImpl);
      await flush();
      for (const chunk of splits) connection.write(chunk);
      await flush();
      expect(fetchImpl).not.toHaveBeenCalled();
      expect(decoded(state.data)).toContain("HTTP/1.1 431 Request Header Fields Too Large\r\n");
    }
  });

  it("rejects oversized headers even when complete in one chunk", async () => {
    const { state, events } = makeEvents();
    const fetchImpl = vi.fn<typeof fetch>();
    const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, fetchImpl);
    await flush();
    connection.write(encoded(`GET / HTTP/1.1\r\nX-Fill: ${"a".repeat(33_000)}\r\n\r\n`));
    await flush();
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(decoded(state.data)).toContain("HTTP/1.1 431 Request Header Fields Too Large\r\n");
    expect(state.closed).toBe(true);
  });

  it("rejects oversized bodies before reading them", async () => {
    const { state, events } = makeEvents();
    const fetchImpl = vi.fn<typeof fetch>();
    const connection = new AcmeProxyConnection(ACME_API_ORIGIN, events, fetchImpl);
    await flush();
    connection.write(
      encoded("POST /big HTTP/1.1\r\nHost: acme\r\nContent-Length: 2000000\r\n\r\n"),
    );
    await flush();
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(decoded(state.data)).toContain("HTTP/1.1 413 Payload Too Large\r\n");
    expect(state.closed).toBe(true);
  });
});
