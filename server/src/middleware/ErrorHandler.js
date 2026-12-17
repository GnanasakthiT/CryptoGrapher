/**
 * Centralized Express error handler translating operational, Mongoose, and Mongo errors.
 */
export function errorHandler(err, _req, res, _next) {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Malformed JSON request body.",
    });
  }

  if (err?.isOperational) {
    return res.status(err.statusCode).json({
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  if (err?.name === "ValidationError") {
    const fields = {};
    for (const [key, value] of Object.entries(err.errors || {})) {
      fields[key] = value.message;
    }
    const firstMessage =
      Object.values(fields)[0] || "Database schema validation failed.";
    return res.status(400).json({
      message: firstMessage,
      details: { fields },
    });
  }

  if (err?.code === 11000) {
    const patternKeys = Object.keys(err.keyPattern || {});
    const duplicateField = patternKeys.includes("Tag")
      ? "Tag"
      : patternKeys[0] || "Tag";
    return res.status(409).json({
      message: `${duplicateField} already exists. ${duplicateField} must be unique.`,
      details: { field: duplicateField },
    });
  }

  if (err?.code === 121) {
    return res.status(400).json({
      message: "Document failed MongoDB schema validation.",
    });
  }

  console.error("Unhandled server error:", err);
  return res.status(500).json({
    message: "Internal server error.",
  });
}
