import { sanitizeForFirestore } from "../lib/firestoreSerializer";
import { ModelCircuitBreaker } from "../services/circuitBreaker";
import { GeminiMetricsTracker } from "../services/metrics";
import { isRetryableError } from "../services/retry";

// Mock class for Firestore testing
class FakeTimestamp {
  constructor(public seconds: number, public nanoseconds: number) {}
  toDate() { return new Date(this.seconds * 1000); }
  toMillis() { return this.seconds * 1000; }
}

class FakeGeoPoint {
  constructor(public latitude: number, public longitude: number) {}
  isEqual() { return true; }
}

class FakeDocumentReference {
  public type = "document";
  constructor(public id: string, public path: string, public firestore: any) {}
}

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion FAILED: ${message}`);
  }
}

async function runTests() {
  console.log("==========================================");
  console.log("       RUNNING AI CAMPAIGN TEST SUITE     ");
  console.log("==========================================");

  let passed = 0;
  let failed = 0;

  const runTest = async (name: string, fn: () => void | Promise<void>) => {
    try {
      await fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err: any) {
      console.error(`[FAIL] ${name}`);
      console.error(err.stack || err);
      failed++;
    }
  };

  // --- Firestore Serializer Tests ---
  await runTest("Serializer: Removes undefined keys, keeps defined", () => {
    const input = {
      name: "John Doe",
      age: undefined,
      party: "INC",
      contact: {
        phone: "123456",
        email: undefined,
      },
    };
    const output = sanitizeForFirestore(input);
    assert(output.name === "John Doe", "keeps strings");
    assert(!("age" in output), "removes undefined age");
    assert(output.party === "INC", "keeps INC party");
    assert(output.contact.phone === "123456", "keeps nested phone");
    assert(!("email" in output.contact), "removes nested undefined email");
  });

  await runTest("Serializer: Converts undefined to null inside arrays", () => {
    const input = {
      values: [1, undefined, "hello", null, undefined],
    };
    const output = sanitizeForFirestore(input);
    assert(output.values[0] === 1, "keeps array primitive");
    assert(output.values[1] === null, "converts undefined to null");
    assert(output.values[2] === "hello", "keeps string");
    assert(output.values[3] === null, "keeps original null");
    assert(output.values[4] === null, "converts last undefined to null");
  });

  await runTest("Serializer: Preserves Date, Timestamp, GeoPoint, and DocumentRef", () => {
    const nativeDate = new Date();
    const mockTimestamp = new FakeTimestamp(1710000000, 0);
    const mockGeoPoint = new FakeGeoPoint(17.385, 78.486);
    const mockDocRef = new FakeDocumentReference("doc123", "voters/doc123", {});

    const input = {
      date: nativeDate,
      time: mockTimestamp,
      loc: mockGeoPoint,
      ref: mockDocRef,
      ignored: undefined,
    };

    const output = sanitizeForFirestore(input);

    assert(output.date === nativeDate, "preserves Native Date");
    assert(output.time === mockTimestamp, "preserves Native/Fake Timestamp");
    assert(output.loc === mockGeoPoint, "preserves Native/Fake GeoPoint");
    assert(output.ref === mockDocRef, "preserves Native/Fake DocumentReference");
    assert(!("ignored" in output), "removes undefined keys alongside classes");
  });

  // --- Circuit Breaker Tests ---
  await runTest("Circuit Breaker: CLOSED -> OPEN -> HALF-OPEN -> CLOSED", () => {
    const cb = ModelCircuitBreaker.getInstance();
    cb.resetAll();

    const modelName = "test-model";

    // Start as Closed
    assert(cb.canRequest(modelName) === true, "New model should be CLOSED");

    // Fail 3 times consecutive
    cb.recordFailure(modelName);
    cb.recordFailure(modelName);
    assert(cb.canRequest(modelName) === true, "Should still allow on 2 failures");
    cb.recordFailure(modelName); // 3rd failure - should trip

    assert(cb.canRequest(modelName) === false, "Model circuit should be OPEN after 3 failures");

    // Success on another model does not recover the tripped one
    cb.recordSuccess("other-model");
    assert(cb.canRequest(modelName) === false, "Tripped model should still be blocked");

    // Recover by recording success
    cb.recordSuccess(modelName);
    assert(cb.canRequest(modelName) === true, "Model circuit should close and allow requests after success");
  });

  // --- Retry and Throttling Helpers ---
  await runTest("Retry Strategy: Correctly classifies retryable vs non-retryable errors", () => {
    // Retryable status codes
    assert(isRetryableError({ status: 503 }) === true, "503 is retryable");
    assert(isRetryableError({ status: 429 }) === true, "429 is retryable");
    assert(isRetryableError({ error: { code: 500 } }) === true, "Nested 500 is retryable");

    // Retryable network errors
    assert(isRetryableError({ code: "ECONNRESET" }) === true, "ECONNRESET is retryable");
    assert(isRetryableError({ code: "ETIMEDOUT" }) === true, "ETIMEDOUT is retryable");

    // Non-retryable
    assert(isRetryableError({ status: 400 }) === false, "400 is not retryable (client error)");
    assert(isRetryableError({ status: 401 }) === false, "401 is not retryable (auth error)");
  });

  // --- Telemetry Metrics Tracker ---
  await runTest("Metrics Tracker: Collects logs & rates accurately", () => {
    const tracker = GeminiMetricsTracker.getInstance();
    tracker.reset();

    tracker.incrementRequests();
    tracker.incrementRequests();
    tracker.incrementSuccess(250); // first success takes 250ms
    tracker.incrementSuccess(150); // second success takes 150ms
    tracker.incrementRetries();
    tracker.incrementFallbacks();

    const metrics = tracker.getMetrics();
    assert(metrics.totalRequests === 2, "tracks total requests");
    assert(metrics.successCount === 2, "tracks successes");
    assert(metrics.averageLatencyMs === 200, "computes correct average latency (200ms)");
    assert(metrics.successRate === 100, "computes success rate");
    assert(metrics.retryCount === 1, "tracks retry counts");
    assert(metrics.fallbackCount === 1, "tracks fallback counts");
  });

  console.log("==========================================");
  console.log(`TEST SUMMARY: Passed: ${passed}, Failed: ${failed}`);
  console.log("==========================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch(err => {
  console.error("Test runner crashed:", err);
  process.exit(1);
});
