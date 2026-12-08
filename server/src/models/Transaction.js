const mongoose = require("mongoose");
const { RECURRENCES } = require("../constants/categories");

const attachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true, maxlength: 150 },
    contentType: { type: String, enum: ["image/png", "image/jpeg", "application/pdf"], required: true },
    size: { type: Number, required: true, min: 1, max: 5 * 1024 * 1024 },
    data: { type: Buffer, required: true, select: false },
  },
  { _id: false }
);

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["income", "expense"], required: true },
    amount: { type: Number, required: true, min: 0.01 },
    category: { type: String, required: true, trim: true, maxlength: 40 }, // default or custom name
    account: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
    note: { type: String, trim: true, maxlength: 200, default: "" },
    date: { type: Date, required: true, default: Date.now },
    attachment: { type: attachmentSchema, default: undefined },
    isRecurring: { type: Boolean, default: false },
    recurrence: { type: String, enum: RECURRENCES },
    nextRunDate: { type: Date },
    occurrenceKey: { type: String, select: false },
  },
  { timestamps: true }
);

transactionSchema.set("toJSON", {
  transform: (_doc, ret) => {
    if (ret.attachment) delete ret.attachment.data;
    delete ret.occurrenceKey;
    delete ret.__v;
    return ret;
  },
});

transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, type: 1, category: 1 });
transactionSchema.index({ user: 1, account: 1 });
transactionSchema.index({ occurrenceKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Transaction", transactionSchema);
