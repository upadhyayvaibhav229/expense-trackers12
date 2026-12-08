const mongoose = require("mongoose");
const Account = require("../models/Account");
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");
const asyncHandler = require("../utils/asyncHandler");

const RANGE_CONFIG = {
  week: { days: 7, unit: "day" },
  month: { months: 1, unit: "day" },
  "3months": { months: 3, unit: "month" },
  year: { months: 12, unit: "month" },
};

function getPeriod(range, asOfDate, now = new Date()) {
  const config = RANGE_CONFIG[range];
  const today = asOfDate
    ? new Date(`${asOfDate}T00:00:00.000Z`)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  let start;

  if (config.days) {
    start = new Date(today);
    start.setUTCDate(start.getUTCDate() - config.days + 1);
  } else {
    start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - config.months + 1, 1));
  }

  const end = new Date(today);
  end.setUTCDate(end.getUTCDate() + 1);

  const buckets = [];
  const cursor = new Date(start);
  while (cursor < end) {
    const key = config.unit === "day"
      ? `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}-${String(cursor.getUTCDate()).padStart(2, "0")}`
      : `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}`;
    buckets.push({
      key,
      label: config.unit === "day"
        ? cursor.toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" })
        : cursor.toLocaleDateString("en", { month: "short", year: "numeric", timeZone: "UTC" }),
    });

    if (config.unit === "day") cursor.setUTCDate(cursor.getUTCDate() + 1);
    else cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }

  return {
    start,
    end,
    unit: config.unit,
    buckets,
    dateFormat: config.unit === "day" ? "%Y-%m-%d" : "%Y-%m",
  };
}

function getDateMatch(userId, { startDate, endDate }) {
  const match = { user: new mongoose.Types.ObjectId(userId) };
  if (startDate || endDate) {
    match.date = {};
    if (startDate) match.date.$gte = new Date(`${startDate}T00:00:00.000Z`);
    if (endDate) {
      const end = new Date(`${endDate}T00:00:00.000Z`);
      end.setUTCDate(end.getUTCDate() + 1);
      match.date.$lt = end;
    }
  }
  return match;
}

function buildTrend(buckets, groupedValues) {
  const values = new Map();
  for (const item of groupedValues) {
    const entry = values.get(item._id.bucket) || { income: 0, expense: 0 };
    entry[item._id.type] = item.total;
    values.set(item._id.bucket, entry);
  }

  return buckets.map(({ key, label }) => ({
    label,
    income: values.get(key)?.income || 0,
    expense: values.get(key)?.expense || 0,
  }));
}

function groupByPeriod(dateFormat) {
  return {
    $dateToString: {
      format: dateFormat,
      date: "$date",
      timezone: "UTC",
    },
  };
}

exports.summary = asyncHandler(async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);
  const now = new Date();
  const asOfDate = req.query.asOfDate;
  const today = asOfDate
    ? new Date(`${asOfDate}T00:00:00.000Z`)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const month = req.query.month || `${today.getUTCFullYear()}-${String(today.getUTCMonth() + 1).padStart(2, "0")}`;
  const [budgetYear, budgetMonth] = month.split("-").map(Number);
  const monthStart = new Date(Date.UTC(budgetYear, budgetMonth - 1, 1));
  const nextMonthStart = new Date(Date.UTC(budgetYear, budgetMonth, 1));
  const overviewPeriod = getPeriod("3months", asOfDate);
  overviewPeriod.start = new Date(Date.UTC(
    overviewPeriod.start.getUTCFullYear(),
    overviewPeriod.start.getUTCMonth() - 3,
    1
  ));
  overviewPeriod.buckets = [];
  const monthCursor = new Date(overviewPeriod.start);
  while (monthCursor < overviewPeriod.end) {
    overviewPeriod.buckets.push({
      key: `${monthCursor.getUTCFullYear()}-${String(monthCursor.getUTCMonth() + 1).padStart(2, "0")}`,
      label: monthCursor.toLocaleDateString("en", { month: "short", year: "numeric", timeZone: "UTC" }),
    });
    monthCursor.setUTCMonth(monthCursor.getUTCMonth() + 1);
  }

  const [accounts, aggregate, recent, budget, upcomingRecurring] = await Promise.all([
    Account.aggregate([
      { $match: { user: userId } },
      { $group: { _id: null, openingBalance: { $sum: "$openingBalance" } } },
    ]),
    Transaction.aggregate([
      { $match: { user: userId } },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: "$type",
                total: { $sum: "$amount" },
                count: { $sum: 1 },
              },
            },
          ],
          overview: [
            { $match: { date: { $gte: overviewPeriod.start, $lt: overviewPeriod.end } } },
            {
              $group: {
                _id: { bucket: groupByPeriod("%Y-%m"), type: "$type" },
                total: { $sum: "$amount" },
              },
            },
          ],
          monthExpenses: [
            {
              $match: {
                type: "expense",
                date: { $gte: monthStart, $lt: nextMonthStart },
              },
            },
            { $group: { _id: null, total: { $sum: "$amount" } } },
          ],
        },
      },
    ]),
    Transaction.find({ user: userId })
      .sort({ date: -1, _id: -1 })
      .limit(5)
      .populate("account", "name"),
    Budget.findOne({ user: userId, month, category: null }).lean(),
    Transaction.find({
      user: userId,
      isRecurring: true,
      nextRunDate: { $exists: true },
    })
      .sort({ nextRunDate: 1, _id: 1 })
      .limit(5)
      .populate("account", "name"),
  ]);

  const totals = aggregate[0]?.totals || [];
  const income = totals.find((item) => item._id === "income");
  const expense = totals.find((item) => item._id === "expense");
  const totalIncome = income?.total || 0;
  const totalExpense = expense?.total || 0;
  const netSavings = totalIncome - totalExpense;
  const monthlySpent = aggregate[0]?.monthExpenses[0]?.total || 0;

  res.json({
    data: {
      balance: (accounts[0]?.openingBalance || 0) + netSavings,
      totalIncome,
      totalExpense,
      netSavings,
      budget: budget?.amount ?? null,
      remaining: budget ? budget.amount - monthlySpent : null,
      percentUsed: budget ? Math.round((monthlySpent / budget.amount) * 100) : 0,
      overview: buildTrend(overviewPeriod.buckets, aggregate[0]?.overview || []),
      recent,
      upcomingRecurring,
    },
  });
});

exports.get = asyncHandler(async (req, res) => {
  const period = getPeriod(req.query.range, req.query.asOfDate);
  const match = {
    user: new mongoose.Types.ObjectId(req.user.id),
    date: { $gte: period.start, $lt: period.end },
  };
  const [result = { totals: [], categories: [], trend: [] }] = await Transaction.aggregate([
    { $match: match },
    {
      $facet: {
        totals: [
          { $group: { _id: "$type", total: { $sum: "$amount" } } },
        ],
        categories: [
          { $match: { type: "expense" } },
          { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } } },
          { $sort: { total: -1 } },
        ],
        trend: [
          {
            $group: {
              _id: { bucket: groupByPeriod(period.dateFormat), type: "$type" },
              total: { $sum: "$amount" },
            },
          },
        ],
      },
    },
  ]);

  const income = result.totals.find((item) => item._id === "income")?.total || 0;
  const expense = result.totals.find((item) => item._id === "expense")?.total || 0;
  const totalExpense = result.categories.reduce((sum, item) => sum + item.total, 0);

  res.json({
    data: {
      range: req.query.range,
      income,
      expense,
      netSavings: income - expense,
      categoryBreakdown: result.categories.map((item) => ({
        category: item._id,
        total: item.total,
        count: item.count,
        percentage: totalExpense ? Number(((item.total / totalExpense) * 100).toFixed(2)) : 0,
      })),
      trend: buildTrend(period.buckets, result.trend),
    },
  });
});

exports.monthly = asyncHandler(async (req, res) => {
  const match = getDateMatch(req.user.id, req.query);
  const grouped = await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          year: { $year: "$date" },
          month: { $month: "$date" },
          type: "$type",
        },
        total: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ]);

  const months = new Map();
  for (const item of grouped) {
    const key = `${item._id.year}-${String(item._id.month).padStart(2, "0")}`;
    const month = months.get(key) || {
      year: item._id.year,
      month: item._id.month,
      income: 0,
      expense: 0,
      count: 0,
    };
    month[item._id.type] = item.total;
    month.count += item.count;
    months.set(key, month);
  }

  res.json({
    data: Array.from(months.values()).map((item) => ({
      ...item,
      net: item.income - item.expense,
    })),
  });
});

exports.categories = asyncHandler(async (req, res) => {
  const match = { ...getDateMatch(req.user.id, req.query), type: "expense" };
  const data = await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$category",
        total: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
    { $sort: { total: -1 } },
    {
      $project: {
        _id: 0,
        category: "$_id",
        total: 1,
        count: 1,
      },
    },
  ]);

  const totalExpense = data.reduce((sum, item) => sum + item.total, 0);
  res.json({
    data: data.map((item) => ({
      ...item,
      percentage: totalExpense ? Number(((item.total / totalExpense) * 100).toFixed(2)) : 0,
    })),
  });
});
