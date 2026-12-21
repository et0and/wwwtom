import { For, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { monoFont } from "../../styles/primitives.stylex";
import { colors } from "../../styles/colors.stylex";
import { textColors } from "../../styles/tokens.stylex";
import { fontSizeSm } from "../../styles/typography.stylex";

export const TOMUI_CODE_DEFAULT_VARIANTS = {
  lang: "ts",
} as const;

export const TOMUI_CODE_LANGS = ["ts", "tsx", "jsonc", "bash", "css"] as const;

export type TomuiCodeLang = (typeof TOMUI_CODE_LANGS)[number];

const styles = stylex.create({
  pre: {
    margin: 0,
    width: "auto",
    borderRadius: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    padding: 0,
    fontFamily: monoFont.fontFamily,
    fontSize: fontSizeSm.fontSize,
    lineHeight: "20px",
    color: textColors["--text-color-tomui-subtle"],
  },
  block: {
    minWidth: 0,
    borderRadius: "0.375rem",
    borderWidth: 1,
    borderColor: colors["--color-tomui-fill"],
    backgroundColor: colors["--color-tomui-base"],
  },
  blockInset: { padding: "0.625rem" },
  highlighted: { color: textColors["--text-color-tomui-brand"] },
});

export type CodeValues = Record<string, { value: string; highlight?: boolean }>;

export interface CodeProps {
  code: string;
  lang?: TomuiCodeLang;
  values?: CodeValues;
  style?: stylex.StyleXStyles;
}

function renderCodeSegments(code: string, values: CodeValues | undefined): JSX.Element {
  if (!values) return <>{code}</>;
  const parts = code.split(/(\{\{[^}]+\}\})/g);
  return (
    <For each={parts}>
      {(part) => {
        const key = part.slice(2, -2);
        const entry = values[key];
        if (part.startsWith("{{") && entry) {
          return (
            <span {...stylex.attrs(entry.highlight && styles.highlighted)}>{entry.value}</span>
          );
        }
        return <>{part}</>;
      }}
    </For>
  );
}

function CodeComponent(props: CodeProps): JSX.Element {
  const merged = merge({ lang: TOMUI_CODE_DEFAULT_VARIANTS.lang }, props);
  const rest = omit(merged, "code", "lang", "style", "values");
  return (
    <pre data-tomui-component="Code" {...stylex.attrs(styles.pre, merged.style)} {...rest}>
      {renderCodeSegments(merged.code, merged.values)}
    </pre>
  );
}

export interface CodeBlockProps {
  code: string;
  lang?: TomuiCodeLang;
  style?: stylex.StyleXStyles;
}

function CodeBlockComponent(props: CodeBlockProps): JSX.Element {
  const merged = merge({ lang: TOMUI_CODE_DEFAULT_VARIANTS.lang }, props);
  return (
    <div {...stylex.attrs(styles.block, merged.style)}>
      <CodeComponent lang={merged.lang} code={merged.code} style={styles.blockInset} />
    </div>
  );
}

export const Code = Object.assign(CodeComponent, {
  Block: CodeBlockComponent,
});

export const CodeBlock = CodeBlockComponent;
