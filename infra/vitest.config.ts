import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "apps/__tests__/**/*.test.ts",
      "hyperdrive/__tests__/**/*.test.ts",
      "secrets/__tests__/**/*.test.ts",
      "runner/src/__tests__/**/*.test.ts",
      "rex/src/__tests__/**/*.test.ts",
      "turbo/src/__tests__/**/*.test.ts",
      "utils/**/__tests__/**/*.test.ts",
    ],
  },
});
