export interface GeminiLogEntry {
  requestId: string;
  timestamp: string;
  model: string;
  attempt: number;
  durationMs: number;
  success: boolean;
  errorType?: string;
  errorMessage?: string;
}

/**
 * Production-grade structured logger for the Gemini client and services.
 */
export class GeminiLogger {
  static log(entry: GeminiLogEntry): void {
    const statusText = entry.success ? "SUCCESS" : "FAILED";
    const logMessage = `[GeminiClient] [${entry.timestamp}] [ID: ${entry.requestId}] Model: ${entry.model} | Status: ${statusText} | Attempt: ${entry.attempt} | Duration: ${entry.durationMs}ms${
      entry.errorType ? ` | ErrorType: ${entry.errorType}` : ""
    }${entry.errorMessage ? ` | Error: ${entry.errorMessage}` : ""}`;

    if (entry.success) {
      console.log(logMessage);
    } else {
      console.error(logMessage);
    }
  }

  static info(message: string, ...args: any[]): void {
    console.log(`[GeminiClient] [INFO] ${message}`, ...args);
  }

  static warn(message: string, ...args: any[]): void {
    console.warn(`[GeminiClient] [WARN] ${message}`, ...args);
  }

  static error(message: string, ...args: any[]): void {
    console.error(`[GeminiClient] [ERROR] ${message}`, ...args);
  }
}
