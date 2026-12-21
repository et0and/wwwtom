/// <reference types="vitest/config" />
import solid from "@solidjs/vite-plugin";
import stylex from "@stylexjs/unplugin";
import { defineConfig } from "vite";
import { stylexOptions } from "./stylex.config";

export default defineConfig({
  plugins: [stylex.vite(stylexOptions), solid()],
  test: {
    environment: "jsdom",
    globals: true,
  },
});
