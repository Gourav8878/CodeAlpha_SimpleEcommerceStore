import type { NextFunction, Request, Response } from 'express';
import env from '../config/env.ts';

export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  if (req.originalUrl.startsWith('/api/')) {
    res.status(404).json({ error: 'API endpoint not found.' });
    return;
  }
  res.status(404).send('Page not found');
}

export function errorHandler(
  err: Error & { statusCode?: number },
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[Server Error]', err);
  const status = err.statusCode || 500;
  const message =
    status >= 500 && env.nodeEnv === 'production'
      ? 'An unexpected server error occurred.'
      : err.message || 'An unexpected server error occurred.';

  res.status(status).json({ error: message });
}
