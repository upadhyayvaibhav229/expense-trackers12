const mongoose = require("mongoose");
const Account = require("../models/Account");
const Transaction = require("../models/Transaction");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

// balance = openingBalance + income - expense (computed, never stored)
exports.list = asyncHandler(async (req, res) => {
  const uid = new mongoose.Types.ObjectId(req.user.id);
  const [accounts, sums] = await Promise.all([
    Account.find({ user: uid }).sort({ createdAt: 1 }).lean(),
    Transaction.aggregate([
      { $match: { user: uid } },
      {
        $group: {
          _id: "$account",
          income: { $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] } },
          expense: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } },
        },
      },
    ]),
  ]);

  const byId = new Map(sums.map((s) => [String(s._id), s]));
  const data = accounts.map((a) => {
    const s = byId.get(String(a._id));
    return { ...a, balance: a.openingBalance + (s?.income || 0) - (s?.expense || 0) };
  });
  res.json({ data, total: data.reduce((sum, a) => sum + a.balance, 0) });
});

exports.create = asyncHandler(async (req, res) => {
  const account = await Account.create({ ...req.body, user: req.user.id });
  res.status(201).json({ data: { ...account.toObject(), balance: account.openingBalance } });
});

exports.update = asyncHandler(async (req, res) => {
  const account = await Account.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!account) throw new ApiError(404, "Account not found");
  res.json({ data: account });
});

exports.remove = asyncHandler(async (req, res) => {
  const owned = await Account.exists({ _id: req.params.id, user: req.user.id });
  if (!owned) throw new ApiError(404, "Account not found");
  if (await Transaction.exists({ account: req.params.id, user: req.user.id })) {
    throw new ApiError(409, "This account still has transactions. Delete or move them first.");
  }
  await Account.deleteOne({ _id: req.params.id, user: req.user.id });
  res.json({ message: "Account deleted" });
});
