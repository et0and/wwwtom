import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { PageLayout } from "../PageLayout";

describe("PageLayout JSON-LD", () => {
  it("escapes a closing script tag in a JSON-LD value", () => {
    const { container } = render(() => (
      <PageLayout
        title="Escaping"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: "</script><script>alert(1)</script>",
          description: "",
          datePublished: "2026-01-01",
          dateModified: "2026-01-01",
          url: "https://tom.so/posts/escaping",
          author: { "@type": "Person", name: "Tom Hackshaw" },
        }}
      >
        <p>body</p>
      </PageLayout>
    ));

    const script = container.querySelector('script[type="application/ld+json"]');
    expect(script?.textContent).toContain("\\u003c/script\\u003e");
    expect(script?.textContent).not.toContain("</script>");
  });
});
