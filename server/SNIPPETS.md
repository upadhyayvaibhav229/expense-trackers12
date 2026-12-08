# Backend Snippets & API Contract

Auth is DONE. Everything below is for you to implement.
The React client already calls these exact endpoints / shapes.

---

## 0. API Contract (what the frontend expects)

All routes are prefixed `/api` and (except register/login) need `Authorization: Bearer <jwt>`.
Errors: `{ "message": "...", "details": [{ "field", "message" }] }`

```
Auth (DONE)
POST   /auth/register     { name, email, password }  -> { token, user }
POST   /auth/login        { email, password }        -> { token, user }
POST   /auth/logout                                  -> { message }
GET    /auth/me                                      -> { user }

Transactions
GET    /transactions      ?page&limit&type&category&account&from&to&minAmount&maxAmount&search
                          -> { data: [tx], pagination: { page, limit, total, pages } }
                          tx.account is populated: { _id, name }
GET    /transactions/export  (same filters, no pagination) -> text/csv
POST   /transactions      { type, amount, category, account, note, date, isRecurring, recurrence }
                          (JSON or multipart/form-data; optional "attachment" field, PNG/JPEG/PDF up to 5 MB)
GET    /transactions/:id  -> { data: tx }
PUT    /transactions/:id  -> { data: tx }
                          (send { removeAttachment: true } to remove its file)
GET    /transactions/:id/attachment -> authenticated file download (owner only)
DELETE /transactions/:id  -> { message }

Categories (custom only; defaults are hard-coded in client + constants/categories.js)
GET    /categories        -> { data: [{ _id, name, type }] }
POST   /categories        { name, type } -> { data: { _id, name, type } }
DELETE /categories/:id

Accounts
GET    /accounts          -> { data: [{ _id, name, type, openingBalance, balance }] }
POST   /accounts          { name, type, openingBalance }
PUT    /accounts/:id
DELETE /accounts/:id

Budgets
GET    /budgets?month=YYYY-MM
                          -> { data: { month,
                                       overall: { _id, amount, spent } | null,
                                       categories: [{ _id, category, amount, spent }] } }
PUT    /budgets           { month, category (string|null), amount }   (upsert)
DELETE /budgets/:id

Goals
GET    /goals             -> { data: [{ _id, name, targetAmount, currentAmount, targetDate }] }
POST   /goals | PUT /goals/:id | DELETE /goals/:id

Analytics
GET    /analytics/summary -> { data: { balance, totalIncome, totalExpense,
                                        budget (number|null), remaining, percentUsed,
                                        recent: [tx x5], upcomingRecurring: [tx x5],
                                        overview: [{ label, income, expense }] } }
GET    /analytics?range=week|month|3months|year
                          -> { data: { income, expense, netSavings,
                                        categoryBreakdown: [{ category, total }],
                                        trend: [{ label, income, expense }] } }
```

---

## 1. Data isolation (the #1 graded thing)

```js
// WRONG: any logged-in user can read any id
Transaction.findById(req.params.id);

// RIGHT: user comes from the JWT, never from body/query
const tx = await Transaction.findOne({ _id: req.params.id, user: req.user.id });
if (!tx) throw new ApiError(404, "Transaction not found"); // 404, not 403: don't leak existence

// On create, force the owner:
await Transaction.create({ ...req.body, user: req.user.id });
```

Also verify that `account` in the body belongs to the user:

```js
const acc = await Account.exists({ _id: req.body.account, user: req.user.id });
if (!acc) throw new ApiError(400, "Invalid account");
```

---

## 2. Zod schemas (transactions)

```js
const { z } = require("zod");
const { RECURRENCES } = require("../constants/categories");

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

exports.createSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.coerce.number().positive().max(1e9),
  category: z.string().trim().min(1).max(40),
  account: objectId,
  note: z.string().trim().max(200).optional().default(""),
  date: z.coerce.date().optional(),                       // default today in controller
  isRecurring: z.preprocess((v) => v === true || v === "true", z.boolean()).default(false),
  recurrence: z.enum(RECURRENCES).optional(),
}).strict().refine((d) => !d.isRecurring || d.recurrence, { message: "Pick a recurrence", path: ["recurrence"] });

exports.updateSchema = exports.createSchema.partial();

exports.listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  type: z.enum(["income", "expense"]).optional(),
  category: z.string().trim().max(40).optional(),
  account: objectId.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  minAmount: z.coerce.number().min(0).optional(),
  maxAmount: z.coerce.number().min(0).optional(),
  search: z.string().trim().max(60).optional(),
}).strict();
```

`z.string()` rejects `?category[$ne]=x` (it arrives as an object) -> 400. That is your NoSQL-injection defence.

---

## 3. Filter builder (shared by list + export + analytics)

```js
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function buildTxFilter(userId, q) {
  const f = { user: new mongoose.Types.ObjectId(userId) }; // always first
  if (q.type) f.type = q.type;
  if (q.category) f.category = q.category;
  if (q.account) f.account = new mongoose.Types.ObjectId(q.account);
  if (q.from || q.to) {
    f.date = {};
    if (q.from) f.date.$gte = q.from;
    if (q.to) { const end = new Date(q.to); end.setHours(23, 59, 59, 999); f.date.$lte = end; }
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
}
```

---

## 4. Pagination

```js
const { page, limit } = req.query;           // already validated + coerced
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
```

---

## 5. Account balance

```js
// one aggregation for all accounts
const sums = await Transaction.aggregate([
  { $match: { user: userObjectId } },
  { $group: {
      _id: "$account",
      income:  { $sum: { $cond: [{ $eq: ["$type", "income"] },  "$amount", 0] } },
      expense: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } },
  } },
]);
// balance = openingBalance + income - expense
```

Dashboard "Total Balance" must equal sum of account balances (if you use opening balances, add them to the formula consistently).

---

## 6. Analytics aggregations

```js
// totals
Transaction.aggregate([
  { $match: { user: uid, date: { $gte: start, $lte: end } } },
  { $group: { _id: "$type", total: { $sum: "$amount" } } },
]);

// category breakdown (expenses)
Transaction.aggregate([
  { $match: { user: uid, type: "expense", date: { $gte: start, $lte: end } } },
  { $group: { _id: "$category", total: { $sum: "$amount" } } },
  { $sort: { total: -1 } },
  { $project: { _id: 0, category: "$_id", total: 1 } },
]);

// trend: bucket by day (week / month) or by month (3months / year)
const unit = { week: "day", month: "day", "3months": "month", year: "month" }[range];
const fmt  = unit === "day" ? "%Y-%m-%d" : "%Y-%m";
Transaction.aggregate([
  { $match: { user: uid, date: { $gte: start, $lte: end } } },
  { $group: {
      _id: { $dateToString: { format: fmt, date: "$date" } },
      income:  { $sum: { $cond: [{ $eq: ["$type", "income"] },  "$amount", 0] } },
      expense: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } },
  } },
  { $sort: { _id: 1 } },
  { $project: { _id: 0, label: "$_id", income: 1, expense: 1 } },
]);
```

Range start dates: week = today-6d, month = first of month (or today-29d), 3months = first of month minus 2, year = Jan 1 (or today-11 months).

---

## 7. Budget "spent" + thresholds

```js
// spent this month, per category and overall
const [y, m] = month.split("-").map(Number);
const start = new Date(y, m - 1, 1);
const end   = new Date(y, m, 1);          // exclusive
const spent = await Transaction.aggregate([
  { $match: { user: uid, type: "expense", date: { $gte: start, $lt: end } } },
  { $group: { _id: "$category", spent: { $sum: "$amount" } } },
]);
const overallSpent = spent.reduce((a, s) => a + s.spent, 0);
```

Thresholds are shown by the frontend, but you can also return `percentUsed`:

```js
const percentUsed = amount > 0 ? Math.round((spent / amount) * 100) : 0;
// 50, 75, 90 warn  |  >= 100 exceeded by (spent - amount)
```

---

## 8. Recurring transactions

```js
function nextDate(date, recurrence) {
  const d = new Date(date);
  const day = d.getDate();
  switch (recurrence) {
    case "daily":   d.setDate(day + 1); break;
    case "weekly":  d.setDate(day + 7); break;
    case "monthly": {
      d.setDate(1); d.setMonth(d.getMonth() + 1);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(day, last));            // Jan 31 -> Feb 28/29
      break;
    }
    case "yearly": {
      d.setDate(1); d.setFullYear(d.getFullYear() + 1);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(day, last));            // Feb 29 -> Feb 28
      break;
    }
  }
  return d;
}

async function processRecurring(userId) {
  const now = new Date();
  const due = await Transaction.find({ user: userId, isRecurring: true, nextRunDate: { $lte: now } });
  for (const t of due) {
    while (t.nextRunDate <= now) {                 // catch up missed periods
      await Transaction.create({
        user: t.user, type: t.type, amount: t.amount, category: t.category,
        account: t.account, note: t.note, date: t.nextRunDate, isRecurring: false,
      });
      t.nextRunDate = nextDate(t.nextRunDate, t.recurrence);
    }
    await t.save();
  }
}
// On create of a recurring tx, initialize nextRunDate with nextDate(date, recurrence).
// The app processes due transactions after a successful login and catches up missed runs.
```

---

## 9. CSV export

```js
const esc = (v) => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s;           // spreadsheet formula injection
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const rows = await Transaction.find(filter).sort({ date: -1 }).populate("account", "name").lean();
const lines = ["Date,Type,Category,Account,Amount,Note"].concat(
  rows.map((r) => [
    r.date.toISOString().slice(0, 10),
    r.type === "income" ? "Income" : "Expense",
    r.category, r.account?.name, r.amount, r.note,
  ].map(esc).join(","))
);
res.setHeader("Content-Type", "text/csv; charset=utf-8");
res.setHeader("Content-Disposition", 'attachment; filename="transactions.csv"');
res.send(lines.join("\n"));
```

---

## 10. Attachments (optional)

```js
// npm i multer
const multer = require("multer");
const upload = multer({
  dest: "uploads/",
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    cb(["image/png", "image/jpeg", "application/pdf"].includes(file.mimetype) ? null : new Error("Unsupported file type"), true),
});
router.post("/", upload.single("attachment"), validate(createSchema), ctrl.create);
```

Note: Render's disk is ephemeral. Mention it in "Known limitations" or use Cloudinary/S3.

---

## 11. Deployment notes

- Render: Root Directory `server`, Build `npm install`, Start `npm start`
- Env: `MONGO_URI` (Atlas), `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_ORIGINS=https://your-app.vercel.app`
- Atlas: Network Access -> allow 0.0.0.0/0 (Render has no fixed IP)
