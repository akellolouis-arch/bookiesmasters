// Shared in-memory API-Football quota/rate-limit guard across backend services.

let quotaBlockedUntilMs = 0;

/**
 * Extracts API-Football error payload when `errors` is a non-empty object or array.
 */
export function extractApiError(data) {
  const errs = data?.errors;
  if (!errs) return null;
  if (Array.isArray(errs)) return errs.length > 0 ? errs : null;
  if (typeof errs === "object") return Object.keys(errs).length > 0 ? errs : null;
  return String(errs);
}

/**
 * Returns milliseconds until next 00:02 UTC (just after API-Football daily reset).
 */
function msUntilNextUtcReset() {
  const now = new Date();
  const nextReset = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + 1,
      0,
      2,
      0,
      0
    )
  );
  return Math.max(60_000, nextReset.getTime() - now.getTime());
}

/**
 * Inspects an API-Football response body and activates a backoff window when
 * daily quota (`errors.requests`) or per-minute rate limit (`errors.rateLimit`) hits.
 */
export function noteApiResponse(data) {
  const err = extractApiError(data);
  if (!err) return null;

  const text = JSON.stringify(err).toLowerCase();
  if (text.includes("request limit") || err?.requests) {
    // Pause until shortly after UTC midnight reset (capped at 6h to recover cleanly)
    const cooldownMs = Math.min(msUntilNextUtcReset(), 6 * 60 * 60 * 1000);
    quotaBlockedUntilMs = Math.max(quotaBlockedUntilMs, Date.now() + cooldownMs);
    console.warn(
      `🛑 API-Football daily quota reached — pausing optional/poller calls until ${new Date(
        quotaBlockedUntilMs
      ).toISOString()}`
    );
  } else if (text.includes("rate limit") || text.includes("too many requests") || err?.rateLimit) {
    quotaBlockedUntilMs = Math.max(quotaBlockedUntilMs, Date.now() + 90_000);
    console.warn("⏳ API-Football per-minute rate limit hit — backing off 90s.");
  }

  return err;
}

export function isQuotaBlocked() {
  return Date.now() < quotaBlockedUntilMs;
}
