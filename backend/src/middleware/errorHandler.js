export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  const status = err.statusCode || 500;
  res.status(status).json({
    message: err.message || 'Internal server error',
    details: err.details || null
  });
}
