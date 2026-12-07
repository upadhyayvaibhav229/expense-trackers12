const { z } = require("zod");

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use a valid YYYY-MM month");
const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Enter a valid date");

exports.rangeQuerySchema = z
  .object({
    range: z.enum(["week", "month", "3months", "year"]).default("month"),
    asOfDate: dateString.optional(),
  })
  .strict();

exports.summaryQuerySchema = z
  .object({
    month: month.optional(),
    asOfDate: dateString.optional(),
  })
  .strict();

exports.dateRangeQuerySchema = z
  .object({
    startDate: dateString.optional(),
    endDate: dateString.optional(),
  })
  .strict()
  .refine(
    ({ startDate, endDate }) => !startDate || !endDate || startDate <= endDate,
    { message: "startDate must be on or before endDate", path: ["endDate"] }
  );
