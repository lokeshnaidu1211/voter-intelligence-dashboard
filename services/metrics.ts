export interface GeminiMetrics {
  totalRequests: number;
  successCount: number;
  failureCount: number;
  retryCount: number;
  fallbackCount: number;
  successRate: number;
  failureRate: number;
  averageLatencyMs: number;
  activeRequests: number;
  queueSize: number;
}

/**
 * Singleton service for gathering telemetry and operational metrics
 * on Gemini API interactions.
 */
export class GeminiMetricsTracker {
  private static instance: GeminiMetricsTracker;

  private totalRequests = 0;
  private successCount = 0;
  private failureCount = 0;
  private totalRetryCount = 0;
  private totalFallbackCount = 0;
  private totalLatencyMs = 0;
  private activeRequestsCount = 0;
  private currentQueueSize = 0;

  private constructor() {}

  public static getInstance(): GeminiMetricsTracker {
    if (!GeminiMetricsTracker.instance) {
      GeminiMetricsTracker.instance = new GeminiMetricsTracker();
    }
    return GeminiMetricsTracker.instance;
  }

  public incrementRequests(): void {
    this.totalRequests++;
  }

  public incrementSuccess(latencyMs: number): void {
    this.successCount++;
    this.totalLatencyMs += latencyMs;
  }

  public incrementFailure(): void {
    this.failureCount++;
  }

  public incrementRetries(): void {
    this.totalRetryCount++;
  }

  public incrementFallbacks(): void {
    this.totalFallbackCount++;
  }

  public incrementActiveRequests(): void {
    this.activeRequestsCount++;
  }

  public decrementActiveRequests(): void {
    if (this.activeRequestsCount > 0) {
      this.activeRequestsCount--;
    }
  }

  public setQueueSize(size: number): void {
    this.currentQueueSize = size;
  }

  public getMetrics(): GeminiMetrics {
    const successRate = this.totalRequests > 0 ? (this.successCount / this.totalRequests) * 100 : 100;
    const failureRate = this.totalRequests > 0 ? (this.failureCount / this.totalRequests) * 100 : 0;
    const averageLatencyMs = this.successCount > 0 ? this.totalLatencyMs / this.successCount : 0;

    return {
      totalRequests: this.totalRequests,
      successCount: this.successCount,
      failureCount: this.failureCount,
      retryCount: this.totalRetryCount,
      fallbackCount: this.totalFallbackCount,
      successRate: Math.round(successRate * 100) / 100,
      failureRate: Math.round(failureRate * 100) / 100,
      averageLatencyMs: Math.round(averageLatencyMs),
      activeRequests: this.activeRequestsCount,
      queueSize: this.currentQueueSize,
    };
  }

  public reset(): void {
    this.totalRequests = 0;
    this.successCount = 0;
    this.failureCount = 0;
    this.totalRetryCount = 0;
    this.totalFallbackCount = 0;
    this.totalLatencyMs = 0;
    this.activeRequestsCount = 0;
    this.currentQueueSize = 0;
  }
}
