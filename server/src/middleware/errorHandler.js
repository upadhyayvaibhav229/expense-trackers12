const { nodeEnv } = require("../config/env");

// Centralized error handler. Always responds { message, details? }.
// eslint-disable-next-line no-unused-vars
module.exports = (err, _req, res, _next) => {
  let status = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let details = err.details;

  if (err.name === "CastError") { status = 400; message = `Invalid ${err.path}`; }
  if (err.name === "MulterError") {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message = err.code === "LIMIT_FILE_SIZE"
      ? "Attachment must be 5 MB or smaller"
      : "Invalid attachment upload";
  }
  if (err.name === "ValidationError" && !err.isOperational) {
    status = 400;
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = "Validation failed";
  }
  if (err.code === 11000) { status = 409; message = "Duplicate value: resource already exists"; }
  if (err.type === "entity.parse.failed") { status = 400; message = "Malformed JSON body"; }

  if (status >= 500) {
    console.error(err);
    if (nodeEnv === "production") message = "Internal server error";
  }

  res.status(status).json({ message, ...(details ? { details } : {}) });
};
