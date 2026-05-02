import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  const status = err.statusCode || 500;
  const message = status === 500 && env.nodeEnv === 'production'
    ? 'Internal server error'
    : err.message || 'Internal server error';

  res.status(status).json({
    message,
    details: err.details || null,
    ...(env.nodeEnv === 'production' ? {} : { stack: err.stack })
  });
}
