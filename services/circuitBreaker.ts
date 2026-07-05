import { GeminiLogger } from "./logger";

export type CircuitState = "CLOSED" | "OPEN" | "HALF-OPEN";

interface ModelState {
  failures: number;
  status: CircuitState;
  lastFailureTime?: number;
}

/**
 * Circuit Breaker pattern to protect the application from cascading failures
 * and to prevent flooding overloaded models.
 */
export class ModelCircuitBreaker {
  private static instance: ModelCircuitBreaker;
  private modelStates: Map<string, ModelState> = new Map();
  
  private readonly failureThreshold = 3; // Trip after 3 consecutive failures
  private readonly cooldownDurationMs = 5 * 60 * 1000; // 5 minutes cooldown

  private constructor() {}

  public static getInstance(): ModelCircuitBreaker {
    if (!ModelCircuitBreaker.instance) {
      ModelCircuitBreaker.instance = new ModelCircuitBreaker();
    }
    return ModelCircuitBreaker.instance;
  }

  /**
   * Checks if a model is currently allowed to receive requests.
   */
  public canRequest(model: string): boolean {
    const state = this.getOrCreateState(model);

    if (state.status === "CLOSED") {
      return true;
    }

    if (state.status === "OPEN") {
      const now = Date.now();
      const elapsed = now - (state.lastFailureTime || 0);

      if (elapsed >= this.cooldownDurationMs) {
        state.status = "HALF-OPEN";
        GeminiLogger.warn(`Circuit Breaker for model [${model}] entered HALF-OPEN state. Probing model health...`);
        return true;
      }

      return false; // Request blocked
    }

    // HALF-OPEN state allows a single probe request to check if healthy
    return true;
  }

  /**
   * Records a successful request for the model. Resets failure count and closes circuit.
   */
  public recordSuccess(model: string): void {
    const state = this.getOrCreateState(model);
    
    if (state.status !== "CLOSED") {
      GeminiLogger.info(`Circuit Breaker for model [${model}] has recovered and is now CLOSED.`);
    }

    state.failures = 0;
    state.status = "CLOSED";
    state.lastFailureTime = undefined;
  }

  /**
   * Records a failure for the model. Trips the circuit to OPEN if threshold is crossed.
   */
  public recordFailure(model: string): void {
    const state = this.getOrCreateState(model);
    state.failures++;
    state.lastFailureTime = Date.now();

    if (state.status === "HALF-OPEN" || state.failures >= this.failureThreshold) {
      state.status = "OPEN";
      GeminiLogger.error(`Circuit Breaker for model [${model}] tripped to OPEN. Requests will be blocked/diverted for 5 minutes.`);
    }
  }

  /**
   * Helper to fetch or initialize state for a model.
   */
  private getOrCreateState(model: string): ModelState {
    if (!this.modelStates.has(model)) {
      this.modelStates.set(model, {
        failures: 0,
        status: "CLOSED",
      });
    }
    return this.modelStates.get(model)!;
  }

  /**
   * Resets all circuit breakers (primarily for tests/monitoring).
   */
  public resetAll(): void {
    this.modelStates.clear();
  }
}
