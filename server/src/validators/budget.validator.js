const { z } = require("zod");

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use a valid YYYY-MM month");
const category = z.string().trim().min(1).max(40).nullable().default(null);
const amount = z.coerce.number().positive("Amount must be greater than 0").max(1e9);

exports.getQuerySchema = z.object({ month }).strict();
exports.upsertSchema = z.object({ month, category, amount }).strict();
