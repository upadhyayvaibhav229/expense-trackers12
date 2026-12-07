const { z } = require("zod");

const base = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(60),
    targetAmount: z.coerce.number().positive().max(1e9),
    currentAmount: z.coerce.number().min(0).max(1e9).default(0),
    targetDate: z.coerce.date(),
  })
  .strict();

exports.createSchema = base;
exports.updateSchema = base.partial();
