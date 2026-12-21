export function customPropertyName(stylexVar: string): string {
  const match = /^var\((--[\w-]+)\)$/.exec(stylexVar);
  if (match?.[1] === undefined) {
    throw new Error(`Expected a defineVars value like var(--x123), received ${stylexVar}`);
  }
  return match[1];
}

export function customProperties(vars: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(vars).map(([key, value]) => [customPropertyName(key), value]),
  );
}
