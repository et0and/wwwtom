import { describe, expect, it } from "vitest";
import { parseTailscaleAddress } from "../rex-status.ts";

describe("parseTailscaleAddress", () => {
  it("extracts the tailnet HTTPS URL from server status", () => {
    const status = `you: uid 1000 over unix
tailscale: running · rex.prawn-rigel.ts.net
  https: https://rex.prawn-rigel.ts.net`;

    expect(parseTailscaleAddress(status)).toBe("https://rex.prawn-rigel.ts.net");
  });

  it("ignores pending HTTPS and login URLs", () => {
    expect(
      parseTailscaleAddress(`tailscale: needs login
  https: pending
  login: https://login.tailscale.com/a/abcdef`),
    ).toBeUndefined();
  });
});
