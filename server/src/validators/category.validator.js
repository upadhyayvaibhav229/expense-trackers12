const { z } = require("zod");

exports.createSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(40),
    type: z.enum(["income", "expense"]),
  })
  .strict();
