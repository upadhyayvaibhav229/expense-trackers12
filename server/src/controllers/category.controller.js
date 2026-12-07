const Category = require("../models/Category");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { EXPENSE_CATEGORIES, INCOME_CATEGORIES } = require("../constants/categories");

exports.list = asyncHandler(async (req, res) => {
  const data = await Category.find({ user: req.user.id }).sort({ type: 1, name: 1 });
  res.json({ data });
});

exports.create = asyncHandler(async (req, res) => {
  const { name, type } = req.body;
  const defaults = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (defaults.some((d) => d.toLowerCase() === name.toLowerCase())) {
    throw new ApiError(409, `"${name}" already exists as a default category`);
  }
  const category = await Category.create({ name, type, user: req.user.id }); // dup -> 409 via error handler
  res.status(201).json({ data: category });
});

exports.remove = asyncHandler(async (req, res) => {
  const category = await Category.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!category) throw new ApiError(404, "Category not found");
  res.json({ message: "Category deleted" });
});
