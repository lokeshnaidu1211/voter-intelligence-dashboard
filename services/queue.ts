import { GeminiMetricsTracker } from "./metrics";
import { GeminiLogger } from "./logger";

/**
 * Token Bucket rate limiter implementation.
 */
class TokenBucket {
  private readonly capacity: number;
  private readonly refillRatePerMs: number;
  private tokens: number;
  private lastRefillTimestamp: number;

  constructor(capacity = 10, refillRatePerSecond = 2) {
    this.capacity = capacity;
    this.tokens = capacity;
    this.refillRatePerMs = refillRatePerSecond / 1000;
    this.lastRefillTimestamp = Date.now();
  }

  /**
   * Attempts to consume one token. Returns true if successful.
   */
  public tryConsume(): boolean {
    this.refill();
    if (this.tokens >= 1) {
      this.tokens -= 1;
      return true;
    }
    return false;
  }

  private refill(): void {
    const now = Date.now();
    const elapsed = now - this.lastRefillTimestamp;
    
    if (elapsed <= 0) return;

    const addedTokens = elapsed * this.refillRatePerMs;
    this.tokens = Math.min(this.capacity, this.tokens + addedTokens);
    this.lastRefillTimestamp = now;
  }
}

/**
 * Queue that manages and throttles concurrent requests and rate limits.
 */
export class GeminiRequestQueue {
  private static instance: GeminiRequestQueue;
  private queue: Array<() => Promise<void>> = [];
  private activeCount = 0;
  
  private readonly maxConcurrency = 3; // Maximum active requests at any one time
  private readonly bucket = new TokenBucket(10, 2); // 10 requests burst, 2 per second steady rate
  private intervalTimer: NodeJS.Timeout | null = null;

  private constructor() {
    // Start periodic processor to run queued tasks when tokens refill
    this.intervalTimer = setInterval(() => {
      this.processQueue();
    }, 100);
  }

  public static getInstance(): GeminiRequestQueue {
    if (!GeminiRequestQueue.instance) {
      GeminiRequestQueue.instance = new GeminiRequestQueue();
    }
    return GeminiRequestQueue.instance;
  }

  /**
   * Enqueues a promise-returning function and resolves when capacity becomes available.
   */
  public enqueue<T>(task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const wrappedTask = async () => {
        try {
          const result = await task();
          resolve(result);
        } catch (error) {
          reject(error);
        } finally {
          this.activeCount--;
          GeminiMetricsTracker.getInstance().decrementActiveRequests();
          this.processQueue();
        }
      };

      this.queue.push(wrappedTask);
      GeminiMetricsTracker.getInstance().setQueueSize(this.queue.length);
      this.processQueue();
    });
  }

  /**
   * Evaluates the queue and schedules tasks based on concurrency and token availability.
   */
  private processQueue(): void {
    if (this.queue.length === 0) {
      return;
    }

    // Check if we are at our concurrency ceiling
    if (this.activeCount >= this.maxConcurrency) {
      return;
    }

    // Check rate limiter token availability
    if (!this.bucket.tryConsume()) {
      return;
    }

    const nextTask = this.queue.shift();
    if (nextTask) {
      this.activeCount++;
      GeminiMetricsTracker.getInstance().incrementActiveRequests();
      GeminiMetricsTracker.getInstance().setQueueSize(this.queue.length);
      
      // Execute asynchronously
      nextTask().catch((err) => {
        GeminiLogger.error("Error executing queued task:", err);
      });
    }
  }

  /**
   * Cleans up running intervals (primarily for server shutdown or tests).
   */
  public shutdown(): void {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
    this.queue = [];
    this.activeCount = 0;
  }
}
