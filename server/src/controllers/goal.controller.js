const Goal = require("../models/Goal");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

exports.list = asyncHandler(async (req, res) => {
  const data = await Goal.find({ user: req.user.id }).sort({ targetDate: 1 });
  res.json({ data });
});

exports.create = asyncHandler(async (req, res) => {
  const goal = await Goal.create({ ...req.body, user: req.user.id });
  res.status(201).json({ data: goal });
});

exports.update = asyncHandler(async (req, res) => {
  const goal = await Goal.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!goal) throw new ApiError(404, "Goal not found");
  res.json({ data: goal });
});

exports.contribute = asyncHandler(async (req, res) => {
  const { amount, source, note } = req.body;
  const goalFilter = { _id: req.params.id, user: req.user.id };
  const goal = await Goal.findOneAndUpdate(
    { ...goalFilter, currentAmount: { $lte: 1e9 - amount } },
    {
      $inc: { currentAmount: amount },
      $push: {
        contributions: {
          amount,
          source,
          note,
          createdAt: new Date(),
        },
      },
    },
    { new: true, runValidators: true }
  );

  if (!goal) {
    if (!(await Goal.exists(goalFilter))) throw new ApiError(404, "Goal not found");
    throw new ApiError(400, "Contribution exceeds the maximum saved amount");
  }

  res.json({ data: goal });
});

exports.remove = asyncHandler(async (req, res) => {
  const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!goal) throw new ApiError(404, "Goal not found");
  res.json({ message: "Goal deleted" });
});
