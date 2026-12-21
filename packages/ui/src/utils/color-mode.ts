import { onSettled } from "solid-js";

export type TomuiColorMode = "light" | "dark";

const COLOR_MODE_QUERY = "(prefers-color-scheme: dark)";

export function applyColorMode(mode: TomuiColorMode): void {
  document.documentElement.dataset.mode = mode;
  document.documentElement.style.colorScheme = mode;
}

export function initColorMode(): () => void {
  const query = window.matchMedia(COLOR_MODE_QUERY);
  const sync = (): void => applyColorMode(query.matches ? "dark" : "light");
  sync();
  query.addEventListener("change", sync);
  return () => query.removeEventListener("change", sync);
}

export function useColorMode(): void {
  onSettled(() => initColorMode());
}
