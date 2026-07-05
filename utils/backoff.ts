/**
 * Implements exponential backoff with full jitter to space out retries
 * and prevent thundering herd problems on upstream services.
 */
export async function waitWithBackoff(
  attempt: number,
  baseDelayMs = 1000,
  maxDelayMs = 10000,
  factor = 2
): Promise<void> {
  // Exponential backoff: baseDelayMs * (factor ^ attempt)
  const exponentialDelay = baseDelayMs * Math.pow(factor, attempt);
  
  // Apply full jitter (random value between 0 and the exponential delay)
  const jitteredDelay = Math.random() * exponentialDelay;
  
  // Cap at max delay
  const finalDelay = Math.min(maxDelayMs, jitteredDelay);
  
  return new Promise(resolve => setTimeout(resolve, finalDelay));
}
