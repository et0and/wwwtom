const TAILSCALE_ADDRESS_PATTERN = /https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.ts\.net/;

export const parseTailscaleAddress = (statusText: string): string | undefined =>
  TAILSCALE_ADDRESS_PATTERN.exec(statusText)?.[0];
