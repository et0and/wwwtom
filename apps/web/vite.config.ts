import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import solid from "@solidjs/vite-plugin";
import stylex from "@stylexjs/unplugin";
import { stylexOptions } from "@tom/ui/stylex.config";
import { defineConfig } from "vite";

if (process.cwd() !== import.meta.dirname) {
  process.chdir(import.meta.dirname);
}

const readGit = (args: string[], fallback: string): string => {
  const result = spawnSync("git", args, { encoding: "utf8" });
  if (result.error !== undefined || result.status !== 0) return fallback;
  const output = result.stdout.trim();
  if (output === "") return fallback;
  return output;
};

const commitHash =
  process.env.GITHUB_SHA?.slice(0, 7) ?? readGit(["rev-parse", "--short", "HEAD"], "");
const appVersion =
  process.env.VITE_APP_VERSION ??
  readGit(["describe", "--tags", "--abbrev=0"], "v0.0.0").replace(/^v/, "");

export default defineConfig(({ command }) => {
  if (command === "serve" && existsSync(".dev.vars")) {
    process.loadEnvFile(".dev.vars");
  }

  return {
    define: {
      "import.meta.env.VITE_APP_VERSION": JSON.stringify(appVersion),
      "import.meta.env.VITE_COMMIT_HASH": JSON.stringify(commitHash),
    },
    plugins: [
      stylex.vite(stylexOptions),
      solid({ start: { middleware: "./src/middleware.ts" }, ssr: true }),
    ],
    resolve: {
      alias: {
        "~/": new URL("./src/", import.meta.url).pathname,
      },
    },
  };
});
