const config = require("../config/env");

function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    code: "NOT_FOUND",
  });
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || "INTERNAL_ERROR";
  let message = err.message || "An unexpected server error occurred";

  if (err.code === "23505") {
    statusCode = 409;
    code = "DUPLICATE_ENTRY";
    message = "A record with these unique fields already exists";
  }

  if (statusCode >= 500) {
    console.error("[api-error]", message, config.nodeEnv === "development" ? err.stack : "");
  }

  const payload = {
    error: message,
    code,
  };

  if (err.details) {
    payload.details = err.details;
  }

  res.status(statusCode).json(payload);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
