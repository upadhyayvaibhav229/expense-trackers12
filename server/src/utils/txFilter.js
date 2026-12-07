const mongoose = require("mongoose");

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Builds the Mongo filter from an ALREADY VALIDATED query (see listQuerySchema).
// Reuse this for list, CSV export and analytics.
module.exports = function buildTxFilter(userId, q) {
  const f = { user: new mongoose.Types.ObjectId(userId) }; // owner always first, from the JWT

  if (q.type) f.type = q.type;
  if (q.category) f.category = q.category;
  if (q.account) f.account = new mongoose.Types.ObjectId(q.account);

  if (q.from || q.to) {
    f.date = {};
    if (q.from) f.date.$gte = q.from;
    if (q.to) {
      const end = new Date(q.to);
      end.setUTCHours(23, 59, 59, 999); // include the whole "to" day
      f.date.$lte = end;
    }
  }

  if (q.minAmount != null || q.maxAmount != null) {
    f.amount = {};
    if (q.minAmount != null) f.amount.$gte = q.minAmount;
    if (q.maxAmount != null) f.amount.$lte = q.maxAmount;
  }

  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), "i");
    const or = [{ note: rx }, { category: rx }];
    if (!Number.isNaN(Number(q.search))) or.push({ amount: Number(q.search) });
    f.$or = or;
  }
  return f;
};
