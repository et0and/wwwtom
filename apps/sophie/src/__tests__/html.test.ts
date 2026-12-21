import { Effect } from "effect";
import { describe, expect, it } from "vitest";
import type { TiptapDoc } from "@tom/schemas/cms";
import { renderTiptapHtml } from "@tom/utils/tiptap-html";

const hostileDoc: TiptapDoc = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: `<script>alert("x")</script>` }],
    },
  ],
};

describe("post html safety", () => {
  it("never passes <script> through the Tiptap renderer", async () => {
    const html = await Effect.runPromise(
      renderTiptapHtml(hostileDoc, () => "https://example.com/x"),
    );
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});
