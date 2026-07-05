import { Request, Response, NextFunction } from "express";

type AsyncHandlerFn = (req: Request, res: Response, next: NextFunction) => Promise<any>;

/**
 * Wraps asynchronous Express route handlers to capture errors 
 * and forward them safely to the next error-handling middleware.
 */
export const asyncHandler = (fn: AsyncHandlerFn) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
