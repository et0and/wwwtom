import { createContext, merge, omit, Show, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { Button } from "../button/button";
import { customProperties } from "../../utils/stylex-vars";
import { bannerAccentVars } from "./banner-vars.stylex";
import { colors } from "../../styles/colors.stylex";
import { textColors } from "../../styles/tokens.stylex";
import type { TomuiBannerVariant } from "./banner";

export type BannerActionVariant = "primary" | "secondary" | "ghost";

export type BannerActionSize = "xs" | "sm";

export interface BannerActionContextValue {
  variant: TomuiBannerVariant;
  size: BannerActionSize;
}

export const BannerActionContext = createContext<BannerActionContextValue>({
  variant: "default",
  size: "sm",
});

const BANNER_ACTION_ACCENTS = {
  default: colors["--color-tomui-info"],
  alert: colors["--color-tomui-warning"],
  error: colors["--color-tomui-danger"],
  secondary: colors["--color-tomui-focus"],
} satisfies Record<TomuiBannerVariant, string>;

const styles = stylex.create({
  secondary: {
    color: "inherit",
    boxShadow: "0 0 0 1px color-mix(in srgb, " + bannerAccentVars.accent + " 50%, transparent)",
    fill: bannerAccentVars.accent,
    ":hover": {
      color: "inherit",
      boxShadow: "0 0 0 1px color-mix(in srgb, " + bannerAccentVars.accent + " 50%, transparent)",
      backgroundColor: "color-mix(in srgb, " + bannerAccentVars.accent + " 10%, transparent)",
    },
  },
  ghost: {
    color: "inherit",
    fill: bannerAccentVars.accent,
    ":hover": {
      backgroundColor: "color-mix(in srgb, " + bannerAccentVars.accent + " 10%, transparent)",
    },
  },
  secondaryMuted: {
    color: "inherit",
    boxShadow:
      "0 0 0 1px color-mix(in srgb, " + colors["--color-tomui-focus"] + " 20%, transparent)",
    fill: textColors["--text-color-tomui-subtle"],
    ":hover": {
      color: "inherit",
      boxShadow:
        "0 0 0 1px color-mix(in srgb, " + colors["--color-tomui-focus"] + " 20%, transparent)",
      backgroundColor:
        "color-mix(in srgb, " + colors["--color-tomui-contrast"] + " 10%, transparent)",
    },
  },
  ghostMuted: {
    color: "inherit",
    fill: textColors["--text-color-tomui-subtle"],
    ":hover": {
      backgroundColor:
        "color-mix(in srgb, " + colors["--color-tomui-contrast"] + " 10%, transparent)",
    },
  },
});

export type BannerActionProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "form" | "ref" | "style" | "title" | "type"
> & {
  children?: JSX.Element;
  icon?: JSX.Element;
  variant?: BannerActionVariant;
  style?: stylex.StyleXStyles;
  title?: string | undefined;
  type?: "button" | "submit" | "reset" | undefined;
};

export function BannerAction(props: BannerActionProps): JSX.Element {
  const merged = merge({ variant: "primary" as BannerActionVariant, type: "button" }, props);
  const rest = omit(merged, "children", "icon", "style", "title", "type", "variant");
  const banner = useContext(BannerActionContext);
  const buttonVariant = (): "primary" | "outline" | "ghost" =>
    merged.variant === "secondary" ? "outline" : merged.variant;
  const isMuted = (): boolean => banner.variant === "secondary";
  const accentStyle = (): Record<string, string> =>
    customProperties({ [bannerAccentVars.accent]: BANNER_ACTION_ACCENTS[banner.variant] });
  const variantStyles = () => {
    if (merged.variant === "secondary") {
      return isMuted() ? styles.secondaryMuted : styles.secondary;
    }
    return isMuted() ? styles.ghostMuted : styles.ghost;
  };
  return (
    <Button
      variant={buttonVariant()}
      size={banner.size}
      style={merged.variant === "primary" ? merged.style : [variantStyles(), merged.style]}
      cssVars={accentStyle()}
      title={merged.title}
      type={merged.type === "submit" || merged.type === "reset" ? merged.type : "button"}
      {...rest}
    >
      <Show when={merged.icon}>{merged.icon}</Show>
      {merged.children}
    </Button>
  );
}
