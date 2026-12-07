const ApiError = require("../utils/ApiError");

// validate(schema, "body" | "query" | "params")
// Replaces the raw input with the parsed (whitelisted + typed) result,
// so unknown keys and operator objects like { $gt: "" } never reach Mongoose.
module.exports = (schema, source = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
    return next(new ApiError(400, "Validation failed", details));
  }
  if (source === "query") {
    // Express 4 allows reassigning req.query
    req.query = result.data;
  } else {
    req[source] = result.data;
  }
  next();
};
