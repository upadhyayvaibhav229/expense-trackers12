const Transaction = require("../models/Transaction");

function nextDate(date, recurrence) {
  const next = new Date(date);
  if (recurrence === "daily") next.setDate(next.getDate() + 1);
  else if (recurrence === "weekly") next.setDate(next.getDate() + 7);
  else if (recurrence === "monthly") next.setMonth(next.getMonth() + 1);
  else if (recurrence === "yearly") next.setFullYear(next.getFullYear() + 1);
  else throw new Error(`Unsupported recurrence: ${recurrence}`);
  return next;
}

async function processRecurring(userId) {
  const now = new Date();
  const filter = { isRecurring: true, nextRunDate: { $lte: now } };
  if (userId) filter.user = userId;

  const templates = await Transaction.find(filter).lean();
  for (const template of templates) {
    let runDate = template.nextRunDate;
    while (runDate <= now) {
      await Transaction.create({
        user: template.user,
        type: template.type,
        amount: template.amount,
        category: template.category,
        account: template.account,
        note: template.note,
        date: runDate,
        isRecurring: false,
      });
      runDate = nextDate(runDate, template.recurrence);
    }
    await Transaction.updateOne(
      { _id: template._id, isRecurring: true, nextRunDate: template.nextRunDate },
      { $set: { nextRunDate: runDate } }
    );
  }
}

module.exports = { nextDate, processRecurring };
