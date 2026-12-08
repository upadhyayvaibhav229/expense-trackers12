const { timingSafeEqual } = require("node:crypto");
const { cronSecret } = require("../config/env");

module.exports = (req, res, next) => {
  if (!cronSecret) {
    return res.status(503).json({ message: "Scheduled task is unavailable" });
  }

  const expected = Buffer.from(`Bearer ${cronSecret}`);
  const actual = Buffer.from(req.get("authorization") || "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  next();
};
