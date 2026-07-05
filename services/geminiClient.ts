import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { ModelCircuitBreaker } from "./circuitBreaker";
import { GeminiRequestQueue } from "./queue";
import { runWithRetry, isRetryableError } from "./retry";
import { GeminiLogger } from "./logger";
import { GeminiMetricsTracker } from "./metrics";

// Standardized error class that holds the required error payload
export class GeminiClientError extends Error {
  public success = false;
  public error: {
    code: string;
    message: string;
    retryAfter: number;
    requestId: string;
    fallbackUsed: boolean;
  };

  constructor(
    code: string,
    message: string,
    requestId: string,
    fallbackUsed: boolean,
    retryAfter = 5
  ) {
    super(message);
    this.name = "GeminiClientError";
    this.error = {
      code,
      message,
      retryAfter,
      requestId,
      fallbackUsed,
    };
  }

  public toJSON() {
    return {
      success: this.success,
      error: this.error,
    };
  }
}

// Instantiate the native client
const apiKey = process.env.GEMINI_API_KEY;
export const nativeAiClient = apiKey
  ? new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// The ordered models list for fallback
const PRIORITY_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
  // Backup models in case of access constraints or migration deprecation
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite"
];

/**
 * Resiliently calls the Gemini API, routing through the request queue, retries,
 * model fallbacks, circuit breakers, and 30-second abort timeouts.
 */
export async function generateContentWithRetry(
  client: GoogleGenAI | null,
  model: string,
  contents: any,
  config: any = {}
): Promise<GenerateContentResponse> {
  const actualClient = client || nativeAiClient;
  if (!actualClient) {
    throw new Error("Gemini API key is not configured.");
  }

  const requestId = `req-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
  const tracker = GeminiMetricsTracker.getInstance();
  tracker.incrementRequests();

  // Create a customized list starting with the requested model, followed by priority fallbacks
  const modelList = Array.from(new Set([model, ...PRIORITY_MODELS]));
  const circuitBreaker = ModelCircuitBreaker.getInstance();
  const queue = GeminiRequestQueue.getInstance();

  let lastError: any = null;
  let fallbackUsed = false;

  for (let mIndex = 0; mIndex < modelList.length; mIndex++) {
    const currentModel = modelList[mIndex];

    if (mIndex > 0) {
      fallbackUsed = true;
    }

    // Check circuit breaker
    if (!circuitBreaker.canRequest(currentModel)) {
      GeminiLogger.warn(`Model [${currentModel}] skipped by Circuit Breaker (marked unhealthy).`);
      tracker.incrementFallbacks();
      continue;
    }

    const startTime = Date.now();

    try {
      // Execute the retry runner for this specific model
      const result = await runWithRetry(
        async (attempt) => {
          // Enqueue the actual API call to respect rate limits and max concurrency
          return await queue.enqueue(async () => {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 seconds abort

            try {
              // Call API with AbortSignal in httpOptions
              const apiPromise = actualClient.models.generateContent({
                model: currentModel,
                contents: contents,
                config: {
                  ...config,
                  // Pass signal via requestOptions / httpOptions if supported natively
                  httpOptions: {
                    signal: controller.signal,
                  },
                },
              });

              // Race with a generic 30s timeout rejection to be absolutely certain
              const timeoutPromise = new Promise<never>((_, reject) => {
                setTimeout(() => reject(new Error("Timeout: Request took longer than 30 seconds")), 30000);
              });

              const response = await Promise.race([apiPromise, timeoutPromise]);
              clearTimeout(timeoutId);
              return response;
            } catch (err: any) {
              clearTimeout(timeoutId);
              // Check if aborted or timed out
              if (err.name === "AbortError" || err.message?.includes("Timeout")) {
                throw new Error("Request timed out after 30 seconds");
              }
              throw err;
            }
          });
        },
        (attempt, err) => {
          // On each retry attempt log details
          GeminiLogger.warn(`Model [${currentModel}] failed on attempt ${attempt}. Retrying...`);
        },
        5 // Up to 5 retries
      );

      // Record successful run
      const duration = Date.now() - startTime;
      circuitBreaker.recordSuccess(currentModel);
      tracker.incrementSuccess(duration);

      GeminiLogger.log({
        requestId,
        timestamp: new Date().toISOString(),
        model: currentModel,
        attempt: 1, // Success inside retry loop
        durationMs: duration,
        success: true,
      });

      return result;
    } catch (err: any) {
      const duration = Date.now() - startTime;
      circuitBreaker.recordFailure(currentModel);
      lastError = err;

      GeminiLogger.log({
        requestId,
        timestamp: new Date().toISOString(),
        model: currentModel,
        attempt: 5,
        durationMs: duration,
        success: false,
        errorType: err.name || "ApiError",
        errorMessage: err.message || String(err),
      });

      // If the error is non-retryable (e.g. 400 parameter error), fall back immediately
      if (!isRetryableError(err)) {
        GeminiLogger.warn(`Model [${currentModel}] threw a permanent error. Moving to fallback immediately...`);
      } else {
        GeminiLogger.warn(`Model [${currentModel}] retry exhaustion. Moving to fallback model...`);
      }

      tracker.incrementFallbacks();
    }
  }

  // All models failed in the fallback chain!
  tracker.incrementFailure();

  const code = lastError?.status === 429 ? "RATE_LIMIT_EXCEEDED" : "MODEL_OVERLOADED";
  throw new GeminiClientError(
    code,
    lastError?.message || "All models in the fallback chain failed.",
    requestId,
    fallbackUsed,
    5
  );
}
