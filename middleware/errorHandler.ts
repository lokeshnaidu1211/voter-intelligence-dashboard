import { Request, Response, NextFunction } from "express";
import { GeminiClientError } from "../services/geminiClient";

/**
 * Production-ready Express error handling middleware.
 * Intercepts GeminiClientError and other standard errors to send highly consistent JSON responses.
 */
export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // If headers already sent, delegate to standard Express handler
  if (res.headersSent) {
    return next(err);
  }

  let code = "INTERNAL_SERVER_ERROR";
  let message = err.message || "An unexpected internal server error occurred.";
  let status = 500;

  // Attempt to parse stringified Firestore Error
  try {
    if (typeof err.message === "string" && err.message.startsWith('{"error":')) {
      const parsed = JSON.parse(err.message);
      const innerErr = parsed.error || "";
      if (
        innerErr.includes("Missing or insufficient permissions") ||
        innerErr.includes("permission-denied") ||
        innerErr.includes("PERMISSION_DENIED")
      ) {
        code = "PERMISSION_DENIED";
        message = "Access denied. Missing or insufficient permissions to complete database operation.";
        status = 403;
      } else if (
        innerErr.includes("unavailable") ||
        innerErr.includes("timeout") ||
        innerErr.includes("deadline-exceeded")
      ) {
        code = "SERVICE_UNAVAILABLE";
        message = "Firestore database service is temporarily unavailable. Please try again later.";
        status = 503;
      } else {
        code = "DATABASE_ERROR";
        message = `Firestore operation failed: ${innerErr}`;
        status = 500;
      }
    } else if (err instanceof GeminiClientError) {
      status = err.error.code === "RATE_LIMIT_EXCEEDED" ? 429 : 503;
      res.status(status).json({
        success: false,
        error: {
          code: err.error.code,
          message: err.message
        }
      });
      return;
    } else if (err.status) {
      status = err.status;
      if (status === 400) code = "BAD_REQUEST";
      else if (status === 401) code = "UNAUTHORIZED";
      else if (status === 403) code = "FORBIDDEN";
      else if (status === 404) code = "NOT_FOUND";
    }
  } catch (e) {
    // Fallback if JSON parsing fails
  }

  // Handle other unexpected errors safely
  console.error("[Unexpected Error Handled]:", err);
  res.status(status).json({
    success: false,
    error: {
      code,
      message,
      requestId: req.headers["x-request-id"] || `err-${Math.random().toString(36).substring(2, 11).toUpperCase()}`
    },
  });
}
