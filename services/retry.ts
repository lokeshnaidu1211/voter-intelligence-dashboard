import { waitWithBackoff } from "../utils/backoff";
import { GeminiLogger } from "./logger";
import { GeminiMetricsTracker } from "./metrics";

/**
 * Evaluates whether an error is retryable based on HTTP status, system codes, and message patterns.
 */
export function isRetryableError(error: any): boolean {
  if (!error) return false;

  // Extract HTTP status or API code
  const status = error.status || error.error?.code || error.statusCode || 0;
  if ([429, 500, 502, 503, 504].includes(status)) {
    return true;
  }

  // Check Node system error codes
  const code = error.code;
  if (
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "EADDRINUSE" ||
    code === "ECONNREFUSED" ||
    code === "EPIPE" ||
    code === "ENOTFOUND"
  ) {
    return true;
  }

  // Inspect message content for transient API/network issue indications
  const message = (error.message || String(error)).toUpperCase();
  if (
    message.includes("TIMEOUT") ||
    message.includes("OVERLOAD") ||
    message.includes("HIGH DEMAND") ||
    message.includes("UNAVAILABLE") ||
    message.includes("RATE_LIMIT") ||
    message.includes("TOO MANY REQUESTS") ||
    message.includes("SPIKES IN DEMAND") ||
    message.includes("TEMPORARY") ||
    message.includes("503") ||
    message.includes("500") ||
    message.includes("429")
  ) {
    return true;
  }

  return false;
}

/**
 * Orchestrates retrying of a task with exponential backoff and metrics collection.
 */
export async function runWithRetry<T>(
  task: (attempt: number) => Promise<T>,
  onRetry: (attempt: number, error: any) => void,
  maxRetries = 5,
  baseDelayMs = 1000,
  maxDelayMs = 12000
): Promise<T> {
  let lastError: any = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await task(attempt);
    } catch (error) {
      lastError = error;

      if (!isRetryableError(error)) {
        // Stop immediately for non-transient, permanent errors (like 400 Bad Request, invalid API keys, etc.)
        GeminiLogger.error(`Permanent (non-retryable) error caught: ${error.message || error}`);
        throw error;
      }

      if (attempt < maxRetries) {
        GeminiMetricsTracker.getInstance().incrementRetries();
        onRetry(attempt, error);
        
        const delay = baseDelayMs * Math.pow(2, attempt - 1); // 1s, 2s, 4s, 8s, 16s...
        GeminiLogger.warn(`Retryable error caught: "${error.message || error}". Waiting with backoff for next attempt...`);
        await waitWithBackoff(attempt, baseDelayMs, maxDelayMs);
      }
    }
  }

  throw lastError;
}
