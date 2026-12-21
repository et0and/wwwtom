import { merge, omit } from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import {
  BOLDABLE_VARIANTS,
  DEFAULT_ELEMENT_BY_VARIANT,
  TOMUI_TEXT_DEFAULT_VARIANTS,
  resolveTextSizeStyle,
  textStyles,
  type TextElement,
  type TomuiTextSize,
  type TomuiTextVariant,
} from "./variants";

export interface TextProps {
  variant?: TomuiTextVariant;
  size?: TomuiTextSize;
  bold?: boolean;
  truncate?: boolean;
  as?: TextElement;
  children?: JSX.Element;
  style?: stylex.StyleXStyles;
  id?: string;
  lang?: string;
  ref?: HTMLElement | ((element: HTMLElement) => void) | undefined;
  title?: string;
}

export function Text(props: TextProps): JSX.Element {
  const merged = merge(
    {
      variant: TOMUI_TEXT_DEFAULT_VARIANTS.variant,
      bold: false,
      size: TOMUI_TEXT_DEFAULT_VARIANTS.size,
      truncate: false,
    },
    props,
  );
  const rest = omit(
    merged,
    "as",
    "bold",
    "children",
    "id",
    "ref",
    "size",
    "style",
    "title",
    "truncate",
    "variant",
  );
  const attrs = () =>
    stylex.attrs(
      textStyles[merged.variant],
      resolveTextSizeStyle(merged.variant, merged.size),
      BOLDABLE_VARIANTS.has(merged.variant) && merged.bold ? textStyles.bold : undefined,
      merged.truncate ? textStyles.truncate : undefined,
      merged.style,
    );
  return (
    <Dynamic
      component={merged.as ?? DEFAULT_ELEMENT_BY_VARIANT[merged.variant]}
      data-tomui-component="Text"
      {...attrs()}
      id={merged.id}
      title={merged.title}
      ref={merged.ref}
      {...rest}
    >
      {merged.children}
    </Dynamic>
  );
}
