const asyncHandler = require("../utils/asyncHandler");
const { processRecurring } = require("../jobs/recurring");

exports.daily = asyncHandler(async (_req, res) => {
  await processRecurring();
  res.json({ message: "Daily recurring transactions processed" });
});
