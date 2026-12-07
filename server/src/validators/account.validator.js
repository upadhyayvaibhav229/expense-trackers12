const { z } = require("zod");
const { ACCOUNT_TYPES } = require("../constants/categories");

const base = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(40),
    type: z.enum(ACCOUNT_TYPES),
    openingBalance: z.coerce.number().min(-1e9).max(1e9).default(0),
  })
  .strict();

exports.createSchema = base;
exports.updateSchema = base.partial();
