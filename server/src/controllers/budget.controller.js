const mongoose = require("mongoose");
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

function getMonthBounds(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return {
    start: new Date(Date.UTC(year, monthNumber - 1, 1)),
    end: new Date(Date.UTC(year, monthNumber, 1)),
  };
}

exports.get = asyncHandler(async (req, res) => {
  const { month } = req.query;
  const { start, end } = getMonthBounds(month);
  const userId = new mongoose.Types.ObjectId(req.user.id);

  const [budgets, spentByCategory] = await Promise.all([
    Budget.find({ user: userId, month }).sort({ category: 1 }).lean(),
    Transaction.aggregate([
      {
        $match: {
          user: userId,
          type: "expense",
          date: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: "$category",
          spent: { $sum: "$amount" },
        },
      },
    ]),
  ]);

  const spent = new Map(spentByCategory.map((item) => [item._id, item.spent]));
  const overallBudget = budgets.find((item) => item.category == null);
  const overallSpent = spentByCategory.reduce((total, item) => total + item.spent, 0);

  res.json({
    data: {
      month,
      overall: overallBudget ? { ...overallBudget, spent: overallSpent } : null,
      categories: budgets
        .filter((item) => item.category != null)
        .map((item) => ({
          ...item,
          spent: spent.get(item.category) || 0,
        })),
    },
  });
});

exports.upsert = asyncHandler(async (req, res) => {
  const { month, category, amount } = req.body;
  const budget = await Budget.findOneAndUpdate(
    { user: req.user.id, month, category },
    { $set: { amount } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ data: budget });
});

exports.remove = asyncHandler(async (req, res) => {
  const budget = await Budget.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id,
  });
  if (!budget) throw new ApiError(404, "Budget not found");
  res.json({ message: "Budget deleted" });
});
