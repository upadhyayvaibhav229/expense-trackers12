const rateLimit = require("express-rate-limit");

const isTest = process.env.NODE_ENV === "test";

// Brute-force protection for login/register.
exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isTest ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts, please try again in 15 minutes." },
});
