const mongoose = require("mongoose");

const contributionSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0.01, max: 1e9 },
    source: { type: String, trim: true, maxlength: 60, default: "" },
    note: { type: String, trim: true, maxlength: 200, default: "" },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

const goalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    targetAmount: { type: Number, required: true, min: 0.01 },
    currentAmount: { type: Number, default: 0, min: 0 },
    targetDate: { type: Date, required: true },
    contributions: { type: [contributionSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Goal", goalSchema);
