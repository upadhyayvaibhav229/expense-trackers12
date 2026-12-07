const { z } = require("zod");
const currencies = require("../constants/currencies");

const email = z.string().trim().toLowerCase().email("Enter a valid email").max(120);
const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password is too long")
  .regex(/[A-Za-z]/, "Password needs a letter")
  .regex(/[0-9]/, "Password needs a number");

exports.registerSchema = z
  .object({ name: z.string().trim().min(2, "Name is too short").max(60), email, password })
  .strict();

exports.loginSchema = z
  .object({ email, password: z.string().min(1, "Password is required").max(72) })
  .strict();

// Keep profile edits to user-facing fields; credentials are managed separately.
exports.profileSchema = z
  .object({
    name: z.string().trim().min(2, "Name is too short").max(60),
    country: z.string().trim().min(1, "Country is required").max(80),
    currency: z.enum(currencies),
  })
  .strict();
