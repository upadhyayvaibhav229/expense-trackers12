const Transaction = require("../models/Transaction");
const Account = require("../models/Account");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const buildTxFilter = require("../utils/txFilter");

// The account in the body must belong to the logged-in user.
async function assertOwnAccount(userId, accountId) {
  const ok = await Account.exists({ _id: accountId, user: userId });
  if (!ok) throw new ApiError(400, "Invalid account");
}

exports.list = asyncHandler(async (req, res) => {
  const { page, limit } = req.query; // validated + coerced by listQuerySchema
  const filter = buildTxFilter(req.user.id, req.query);

  const [data, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ date: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("account", "name"),
    Transaction.countDocuments(filter),
  ]);

  res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

exports.getOne = asyncHandler(async (req, res) => {
  const tx = await Transaction.findOne({ _id: req.params.id, user: req.user.id }).populate("account", "name");
  if (!tx) throw new ApiError(404, "Transaction not found"); // 404, not 403: don't reveal it exists
  res.json({ data: tx });
});

exports.create = asyncHandler(async (req, res) => {
  await assertOwnAccount(req.user.id, req.body.account);
  const tx = await Transaction.create({
    ...req.body,
    date: req.body.date || new Date(),
    recurrence: req.body.isRecurring ? req.body.recurrence : undefined,
    user: req.user.id, // forced from the JWT
  });
  // TODO (you): if tx.isRecurring, set tx.nextRunDate (see SNIPPETS.md section 8)
  await tx.populate("account", "name");
  res.status(201).json({ data: tx });
});

exports.update = asyncHandler(async (req, res) => {
  if (req.body.account) await assertOwnAccount(req.user.id, req.body.account);

  const update = { ...req.body };
  if (update.isRecurring === false) update.recurrence = undefined;

  const tx = await Transaction.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: update },
    { new: true, runValidators: true }
  ).populate("account", "name");
  if (!tx) throw new ApiError(404, "Transaction not found");
  res.json({ data: tx });
});

exports.remove = asyncHandler(async (req, res) => {
  const tx = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!tx) throw new ApiError(404, "Transaction not found");
  res.json({ message: "Transaction deleted" });
});

// TODO (you): exportCsv  (SNIPPETS.md section 9) - use buildTxFilter, no pagination
