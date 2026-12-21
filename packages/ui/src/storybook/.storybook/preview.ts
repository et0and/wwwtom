import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import { definePreview } from "storybook-solidjs-vite";
import { themes } from "storybook/theming";
import { useColorMode } from "@tom/ui/color-mode";
import "./tomui.css";

const prefersDark = globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches === true;

export default definePreview({
  addons: [addonDocs(), addonA11y()],
  decorators: [
    (Story) => {
      useColorMode();
      document.body.style.backgroundColor = "var(--color-tomui-canvas)";
      document.body.style.color = "var(--text-color-tomui-default)";
      return Story();
    },
  ],
  parameters: {
    docs: {
      theme: prefersDark ? themes.dark : themes.light,
    },
    actions: {
      argTypesRegex: "^on.*",
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: "todo",
    },
  },
});
