const { z } = require("zod");
const { RECURRENCES } = require("../constants/categories");
const { objectId } = require("./common");

const bool = z.preprocess((v) => v === true || v === "true", z.boolean());

const base = z
  .object({
    type: z.enum(["income", "expense"]),
    amount: z.coerce.number().positive("Amount must be greater than 0").max(1e9),
    category: z.string().trim().min(1, "Category is required").max(40),
    account: objectId,
    note: z.string().trim().max(200).default(""),
    date: z.coerce.date().optional(), // controller defaults to now
    isRecurring: bool.default(false),
    recurrence: z.enum(RECURRENCES).optional(),
  })
  .strict();

exports.createSchema = base.refine((d) => !d.isRecurring || d.recurrence, {
  message: "Pick a recurrence",
  path: ["recurrence"],
});

exports.updateSchema = base
  .partial()
  .extend({ removeAttachment: bool.optional() })
  .refine((d) => d.isRecurring !== true || d.recurrence, { message: "Pick a recurrence", path: ["recurrence"] })
  .refine(
    (d) => Object.keys(d).some((key) => key !== "removeAttachment") || d.removeAttachment === true,
    { message: "Nothing to update" }
  );

exports.listQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    type: z.enum(["income", "expense"]).optional(),
    category: z.string().trim().max(40).optional(),
    account: objectId.optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    minAmount: z.coerce.number().min(0).optional(),
    maxAmount: z.coerce.number().min(0).optional(),
    search: z.string().trim().max(60).optional(),
  })
  .strict();
