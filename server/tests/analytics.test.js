const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const Account = require("../src/models/Account");
const Transaction = require("../src/models/Transaction");
const app = require("../src/app");

let mongod;
let token;
let account;
let userId;
let transactionDate;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  await mongoose.connection.dropDatabase();

  const registered = await request(app).post("/api/auth/register").send({
    name: "Analytics User",
    email: "analytics@example.com",
    password: "Passw0rd123",
  });
  token = registered.body.token;
  userId = registered.body.user.id;
  account = await Account.create({
    user: userId,
    name: "Savings",
    type: "Savings",
    openingBalance: 20,
  });

  transactionDate = new Date();
  await Transaction.create([
    {
      user: userId,
      account: account._id,
      type: "income",
      amount: 100,
      category: "Salary",
      date: transactionDate,
    },
    {
      user: userId,
      account: account._id,
      type: "expense",
      amount: 25,
      category: "Food",
      date: transactionDate,
    },
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe("analytics routes", () => {
  it("returns authenticated, user-scoped data in the shape used by the analytics page", async () => {
    const otherUser = await request(app).post("/api/auth/register").send({
      name: "Other User",
      email: "other@example.com",
      password: "Passw0rd123",
    });
    const otherAccount = await Account.findOne({ user: otherUser.body.user.id });
    await Transaction.create({
      user: otherUser.body.user.id,
      account: otherAccount._id,
      type: "expense",
      amount: 500,
      category: "Travel",
      date: new Date(),
    });

    const response = await request(app)
      .get("/api/analytics?range=month")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      income: 100,
      expense: 25,
      netSavings: 75,
    });
    expect(response.body.data.categoryBreakdown).toEqual([
      expect.objectContaining({ category: "Food", total: 25, percentage: 100 }),
    ]);
    expect(response.body.data.trend).toEqual(
      expect.arrayContaining([expect.objectContaining({ income: 100, expense: 25 })])
    );
  });

  it("returns dashboard summary and rejects unsupported ranges", async () => {
    const nextRunDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await Transaction.create({
      user: userId,
      account: account._id,
      type: "expense",
      amount: 1200,
      category: "Rent",
      date: transactionDate,
      isRecurring: true,
      recurrence: "monthly",
      nextRunDate,
    });

    const summary = await request(app)
      .get("/api/analytics/summary")
      .set("Authorization", `Bearer ${token}`);
    expect(summary.status).toBe(200);
    expect(summary.body.data).toMatchObject({
      balance: -1105, // the repeating Rent entry is itself a real expense
      totalIncome: 100,
      totalExpense: 1225,
      budget: null,
    });
    expect(summary.body.data.upcomingRecurring).toEqual([
      expect.objectContaining({
        category: "Rent",
        amount: 1200,
        recurrence: "monthly",
        nextRunDate: nextRunDate.toISOString(),
        account: expect.objectContaining({ name: "Savings" }),
      }),
    ]);

    const invalid = await request(app)
      .get("/api/analytics?range=decade")
      .set("Authorization", `Bearer ${token}`);
    expect(invalid.status).toBe(400);
  });

  it("uses the client's local date to include transactions dated today", async () => {
    const now = transactionDate;
    const clientToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
    await Transaction.create({
      user: userId,
      account: account._id,
      type: "income",
      amount: 50,
      category: "Freelance",
      date: clientToday,
    });

    const response = await request(app)
      .get(`/api/analytics?range=month&asOfDate=${clientToday.toISOString().slice(0, 10)}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    const baseIncome = clientToday.getUTCFullYear() === now.getUTCFullYear()
      && clientToday.getUTCMonth() === now.getUTCMonth()
      ? 100
      : 0;
    expect(response.body.data.income).toBe(baseIncome + 50);
  });

  it("requires authentication and validates date filters", async () => {
    const unauthorized = await request(app).get("/api/analytics");
    expect(unauthorized.status).toBe(401);

    const invalidDate = await request(app)
      .get("/api/analytics/categories?startDate=2026-02-31")
      .set("Authorization", `Bearer ${token}`);
    expect(invalidDate.status).toBe(400);
  });
});
