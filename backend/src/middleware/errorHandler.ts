
import type { ErrorRequestHandler } from 'express';

const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next
) => {
  console.error('API Error:', error);

  const statusCode =
    typeof error.statusCode === 'number'
      ? error.statusCode
      : typeof error.status === 'number'
        ? error.status
        : 500;

  const message =
    statusCode >= 500
      ? 'An unexpected server error occurred.'
      : error.message || 'Request failed.';

  res.status(statusCode).json({
    success: false,
    error: message,
  });
};

export default errorHandler;
