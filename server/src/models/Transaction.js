const mongoose = require("mongoose");
const { RECURRENCES } = require("../constants/categories");

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["income", "expense"], required: true },
    amount: { type: Number, required: true, min: 0.01 },
    category: { type: String, required: true, trim: true, maxlength: 40 }, // default or custom name
    account: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
    note: { type: String, trim: true, maxlength: 200, default: "" },
    date: { type: Date, required: true, default: Date.now },
    attachment: { type: String },
    isRecurring: { type: Boolean, default: false },
    recurrence: { type: String, enum: RECURRENCES },
    nextRunDate: { type: Date }, // TODO (you): set by the recurring engine
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, type: 1, category: 1 });
transactionSchema.index({ user: 1, account: 1 });

module.exports = mongoose.model("Transaction", transactionSchema);
