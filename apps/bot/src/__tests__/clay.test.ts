import { describe, expect, it } from "vitest";
import { persona, readableText } from "../clay.ts";

describe("persona", () => {
  it("names him and states what he can do", () => {
    const prompt = persona([], 0, "Pacific/Auckland");

    expect(prompt).toContain("You are Clay");
    expect(prompt).toContain("remember");
    expect(prompt).toContain("search_web");
    expect(prompt).toContain("no stored facts");
  });

  it("lists stored facts oldest first", () => {
    const prompt = persona(
      ["My sister is called Ada", "I prefer short answers"],
      0,
      "Pacific/Auckland",
    );

    expect(prompt).toContain("- My sister is called Ada");
    expect(prompt.indexOf("My sister")).toBeLessThan(prompt.indexOf("I prefer"));
  });

  it("points at search_history when older messages are out of view", () => {
    expect(persona([], 42, "Pacific/Auckland")).toContain("42 earlier messages are not in view");
    expect(persona([], 42, "Pacific/Auckland")).toContain("search_history");
  });
});

describe("readableText", () => {
  it("keeps the text and drops the markup", () => {
    const html =
      "<html><head><title>t</title><style>p{}</style></head><body><h1>Hi</h1><p>There &amp; back.</p></body></html>";

    expect(readableText(html)).toBe("Hi There & back.");
  });

  it("drops scripts and noscript blocks entirely", () => {
    const html = "<p>keep</p><script>alert(1)</script><noscript>fallback</noscript>";

    expect(readableText(html)).toBe("keep");
  });

  it("does not unescape twice", () => {
    // `&amp;lt;` is the literal text "&lt;", not a less-than sign.
    expect(readableText("<p>&amp;lt;</p>")).toBe("&lt;");
  });

  it("tolerates a space before a closing script tag", () => {
    expect(readableText("<p>keep</p><script>x()</script >")).toBe("keep");
  });

  it("collapses whitespace", () => {
    expect(readableText("<p>a\n\n   b</p>")).toBe("a b");
  });
});
