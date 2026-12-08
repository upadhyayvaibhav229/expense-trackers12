const User = require("../models/User");
const Account = require("../models/Account");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const generateToken = require("../utils/generateToken");
const { processRecurring } = require("../jobs/recurring");

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  country: u.country,
  currency: u.currency,
});

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) throw new ApiError(409, "Email is already registered");

  const user = await User.create({ name, email, password });
  await Account.create({ user: user._id, name: "Cash", type: "Cash", openingBalance: 0 }); // default account
  res.status(201).json({ token: generateToken(user.id), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");
  // Same message for unknown email and wrong password: no user enumeration.
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, "Invalid email or password");

  await processRecurring(user.id);
  res.json({ token: generateToken(user.id), user: publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, country, currency } = req.body;
  req.user.name = name;
  req.user.country = country;
  req.user.currency = currency;
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

// JWT is stateless: the client discards the token. Endpoint exists so the UI has one logout call.
exports.logout = (_req, res) => res.json({ message: "Logged out" });
