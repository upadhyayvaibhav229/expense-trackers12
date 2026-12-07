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
exports.contributionSchema = z
  .object({
    amount: z.coerce.number().positive("Contribution must be greater than 0").max(1e9),
    source: z.string().trim().max(60).optional().default(""),
    note: z.string().trim().max(200).optional().default(""),
  })
  .strict();
