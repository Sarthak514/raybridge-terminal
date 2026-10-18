export function errorHandler(err, req, res, next) {
  console.error("[Backend Error]", err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    error: {
      message: err.message || "Internal Server Error",
      code: err.code || "INTERNAL_ERROR",
      ...(process.env.NODE_ENV === "development" ? { stack: err.stack } : {}),
    },
  });
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      message: `Endpoint ${req.method} ${req.originalUrl} not found`,
      code: "NOT_FOUND",
    },
  });
}
