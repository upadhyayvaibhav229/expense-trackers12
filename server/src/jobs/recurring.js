const Transaction = require("../models/Transaction");

// anchorDay keeps monthly/yearly schedules on their original day (31 Jan -> 28 Feb -> 31 Mar)
function nextDate(date, recurrence, anchorDay) {
  const next = new Date(date);
  if (recurrence === "daily") next.setUTCDate(next.getUTCDate() + 1);
  else if (recurrence === "weekly") next.setUTCDate(next.getUTCDate() + 7);
  else if (recurrence === "monthly" || recurrence === "yearly") {
    const day = anchorDay || next.getUTCDate();
    next.setUTCDate(1);
    if (recurrence === "monthly") next.setUTCMonth(next.getUTCMonth() + 1);
    else next.setUTCFullYear(next.getUTCFullYear() + 1);

    const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
    next.setUTCDate(Math.min(day, lastDay));
  }
  else throw new Error(`Unsupported recurrence: ${recurrence}`);
  return next;
}

async function processRecurring(userId) {
  const now = new Date();
  const filter = {
    isRecurring: true,
    $or: [
      { nextRunDate: { $lte: now } },
      { nextRunDate: { $exists: false } },
    ],
  };
  if (userId) filter.user = userId;

  const templates = await Transaction.find(filter).lean();
  for (const template of templates) {
    const anchorDay = template.date ? new Date(template.date).getUTCDate() : undefined;
    let runDate = template.nextRunDate || nextDate(template.date, template.recurrence);
    while (runDate <= now) {
      const occurrenceKey = `${template._id}:${runDate.toISOString()}`;
      try {
        await Transaction.create({
          user: template.user,
          type: template.type,
          amount: template.amount,
          category: template.category,
          account: template.account,
          note: template.note,
          date: runDate,
          isRecurring: false,
          occurrenceKey,
        });
      } catch (error) {
        const duplicateOccurrence = error.code === 11000
          && ((error.keyPattern && error.keyPattern.occurrenceKey)
            || (error.keyValue && error.keyValue.occurrenceKey));
        if (!duplicateOccurrence) throw error;
      }

      const nextRunDate = nextDate(runDate, template.recurrence, anchorDay);
      const filter = {
        _id: template._id,
        isRecurring: true,
        nextRunDate: template.nextRunDate || { $exists: false },
      };
      const result = await Transaction.updateOne(filter, { $set: { nextRunDate } });
      if (result.matchedCount === 0) break;
      template.nextRunDate = nextRunDate;
      runDate = nextRunDate;
    }
    if (!template.nextRunDate && runDate > now) {
      await Transaction.updateOne(
        { _id: template._id, isRecurring: true, nextRunDate: { $exists: false } },
        { $set: { nextRunDate: runDate } }
      );
    }
  }
}

module.exports = { nextDate, processRecurring };
