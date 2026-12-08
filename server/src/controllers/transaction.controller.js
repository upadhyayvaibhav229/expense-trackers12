const Transaction = require("../models/Transaction");
const Account = require("../models/Account");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const buildTxFilter = require("../utils/txFilter");
const { nextDate } = require("../jobs/recurring");

function attachmentData(file) {
  if (!file) return undefined;

  const buffer = file.buffer;
  const validSignature =
    (file.mimetype === "image/png" && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
    || (file.mimetype === "image/jpeg" && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255)
    || (file.mimetype === "application/pdf" && buffer.subarray(0, 5).toString("ascii") === "%PDF-");

  if (!validSignature) {
    throw new ApiError(400, "Attachment content does not match a supported file type");
  }

  const filename = (file.originalname || "attachment")
    .split(/[\\/]/)
    .pop()
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .slice(0, 150) || "attachment";

  return {
    filename,
    contentType: file.mimetype,
    size: file.size,
    data: buffer,
  };
}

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
  const date = req.body.date || new Date();
  const tx = await Transaction.create({
    ...req.body,
    date,
    ...(req.file ? { attachment: attachmentData(req.file) } : {}),
    recurrence: req.body.isRecurring ? req.body.recurrence : undefined,
    nextRunDate: req.body.isRecurring ? nextDate(date, req.body.recurrence) : undefined,
    user: req.user.id, // forced from the JWT
  });
  await tx.populate("account", "name");
  res.status(201).json({ data: tx });
});

exports.getAttachment = asyncHandler(async (req, res) => {
  const tx = await Transaction.findOne({ _id: req.params.id, user: req.user.id })
    .select("+attachment.data");
  if (!tx || !tx.attachment) throw new ApiError(404, "Attachment not found");

  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, no-store");
  res.attachment(tx.attachment.filename);
  res.type(tx.attachment.contentType);
  res.send(tx.attachment.data);
});

exports.update = asyncHandler(async (req, res) => {
  if (req.body.account) await assertOwnAccount(req.user.id, req.body.account);

  const existing = await Transaction.findOne({ _id: req.params.id, user: req.user.id });
  if (!existing) throw new ApiError(404, "Transaction not found");
  if (req.file && req.body.removeAttachment) {
    throw new ApiError(400, "Upload a replacement or remove the current attachment, not both");
  }

  const update = { ...req.body };
  delete update.removeAttachment;
  if (req.file) update.attachment = attachmentData(req.file);
  const isRecurring = update.isRecurring === undefined ? existing.isRecurring : update.isRecurring;
  const recurrence = update.recurrence || existing.recurrence;
  const date = update.date || existing.date;
  // The form always sends date and recurrence, so compare values before resetting the schedule
  const day = (d) => new Date(d).toISOString().slice(0, 10);
  const scheduleChanged = !existing.isRecurring
    || !existing.nextRunDate
    || recurrence !== existing.recurrence
    || day(date) !== day(existing.date);
  const unset = {};
  if (req.body.removeAttachment) unset.attachment = 1;
  if (!isRecurring) {
    delete update.recurrence; // $set and $unset on one field is a MongoDB conflict
    unset.recurrence = 1;
    unset.nextRunDate = 1;
  } else if (scheduleChanged) {
    update.nextRunDate = nextDate(date, recurrence);
  }
  if (req.file) delete unset.attachment;

  const updateDoc = {};
  if (Object.keys(update).length) updateDoc.$set = update;
  if (Object.keys(unset).length) updateDoc.$unset = unset;
  const tx = await Transaction.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    updateDoc,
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

exports.exportCsv = asyncHandler(async (req, res) => {
  const filter = buildTxFilter(req.user.id, req.query);
  const rows = await Transaction.find(filter)
    .sort({ date: -1 })
    .populate("account", "name")
    .lean();

  const esc = (value) => {
    let text = String(value ?? "");
    if (/^[=+\-@]/.test(text)) text = "'" + text;
    return /[\",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  const lines = ["Date,Type,Category,Account,Amount,Note"].concat(
    rows.map((row) => [
      row.date.toISOString().slice(0, 10),
      row.type === "income" ? "Income" : "Expense",
      row.category,
      row.account?.name,
      row.amount,
      row.note,
    ].map(esc).join(","))
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="transactions.csv"');
  res.send(lines.join("\n"));
});
