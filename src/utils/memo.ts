export function withMemo<A extends unknown[], R>(compute: (...args: A) => R, toKey: (...args: A) => string): (...args: A) => R {
  const results = new Map<string, R>();

  return (...args) => {
    const key = toKey(...args);
    const cached = results.get(key);
    if (cached !== undefined) return cached;

    const result = compute(...args);
    results.set(key, result);
    return result;
  };
}
