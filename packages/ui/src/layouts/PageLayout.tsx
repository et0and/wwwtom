import type { Component, Accessor } from "solid-js";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { createMemo, untrack } from "solid-js";
import type { JsonLd } from "@tom/schemas/jsonld";
import { Metadata } from "./Meta";

const resolveProp = (value: string | Accessor<string> | undefined): string | undefined =>
  value instanceof Function ? value() : value;

const serializeJsonLd = (value: JsonLd): string =>
  JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

const styles = stylex.create({
  main: {
    marginInline: "auto",
    padding: "2rem",
    maxWidth: "750px",
  },
});

interface PageLayoutProps {
  children: JSX.Element;
  title?: string | Accessor<string>;
  description?: string | Accessor<string>;
  canonical?: string | Accessor<string>;
  frontmatter?: {
    title: string;
    summary: string;
    publishedAt: string;
  };
  jsonLd?: JsonLd;
  style?: stylex.StyleXStyles;
}

export const PageLayout: Component<PageLayoutProps> = (props) => {
  const title = createMemo(() => props.frontmatter?.title ?? resolveProp(props.title) ?? "");
  const description = createMemo(
    () => props.frontmatter?.summary ?? resolveProp(props.description) ?? "",
  );
  const canonical = createMemo(() => resolveProp(props.canonical));
  const canonicalUrl = untrack(() => canonical());

  return (
    <div {...stylex.attrs(props.style)}>
      <Metadata
        title={title()}
        metaType="description"
        metaContent={description()}
        {...(canonicalUrl && { canonical: canonicalUrl })}
      />
      {props.jsonLd && (
        <script type="application/ld+json" innerHTML={serializeJsonLd(props.jsonLd)} />
      )}
      <main id="main" {...stylex.attrs(styles.main)}>
        {props.children}
      </main>
    </div>
  );
};
