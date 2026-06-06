// Reasonable defaults — adjust freely during development
const DEFAULTS = {
  cooldownMs: 1500,
  timeoutMs: 15_000,
};

const inFlight = new Set<string>();
const lastCallTime = new Map<string, number>();

/**
 * Wraps an API call with:
 * - duplicate-request prevention (same key can't run concurrently)
 * - cooldown between successive calls of the same key
 * - automatic timeout
 */
export async function apiRequest<T>(
  key: string,
  fn: () => Promise<T>,
  opts: { cooldownMs?: number; timeoutMs?: number } = {},
): Promise<T> {
  const cooldownMs = opts.cooldownMs ?? DEFAULTS.cooldownMs;
  const timeoutMs = opts.timeoutMs ?? DEFAULTS.timeoutMs;

  if (inFlight.has(key)) {
    throw new Error(`A ${key} request is already in progress.`);
  }

  const elapsed = Date.now() - (lastCallTime.get(key) ?? 0);
  if (elapsed < cooldownMs) {
    const waitS = Math.ceil((cooldownMs - elapsed) / 1000);
    throw new Error(`Please wait ${waitS}s before trying again.`);
  }

  inFlight.add(key);
  lastCallTime.set(key, Date.now());

  // timeoutId must be cleared in finally — if fn() wins the race, the dangling
  // setTimeout would otherwise fire later and reject an unobserved promise,
  // producing an unhandled rejection warning.
  let timeoutId: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error(`Request timed out after ${timeoutMs / 1000}s.`)),
      timeoutMs,
    );
  });

  try {
    return await Promise.race([fn(), timeout]);
  } finally {
    clearTimeout(timeoutId!);
    inFlight.delete(key);
  }
}
