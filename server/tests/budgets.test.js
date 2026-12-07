const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const Account = require("../src/models/Account");
const Budget = require("../src/models/Budget");
const Transaction = require("../src/models/Transaction");
const app = require("../src/app");

let mongod;
let token;
let userId;
let month;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  await mongoose.connection.dropDatabase();

  const registered = await request(app).post("/api/auth/register").send({
    name: "Budget User",
    email: "budget@example.com",
    password: "Passw0rd123",
  });
  token = registered.body.token;
  userId = registered.body.user.id;

  const now = new Date();
  month = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const account = await Account.findOne({ user: userId });
  await Transaction.create([
    { user: userId, account: account._id, type: "expense", amount: 10, category: "Food", date: now },
    { user: userId, account: account._id, type: "expense", amount: 5, category: "Bills", date: now },
    { user: userId, account: account._id, type: "income", amount: 100, category: "Salary", date: now },
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe("budget routes", () => {
  it("upserts budgets and returns overall and category spending for the month", async () => {
    const overall = await request(app)
      .put("/api/budgets")
      .set("Authorization", `Bearer ${token}`)
      .send({ month, amount: 100 });
    const category = await request(app)
      .put("/api/budgets")
      .set("Authorization", `Bearer ${token}`)
      .send({ month, category: "Food", amount: 20 });

    expect(overall.status).toBe(200);
    expect(category.status).toBe(200);

    const updated = await request(app)
      .put("/api/budgets")
      .set("Authorization", `Bearer ${token}`)
      .send({ month, amount: 80 });
    expect(updated.body.data.amount).toBe(80);
    expect(await Budget.countDocuments({ user: userId, month })).toBe(2);

    const response = await request(app)
      .get(`/api/budgets?month=${month}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.overall).toMatchObject({ amount: 80, spent: 15 });
    expect(response.body.data.categories).toEqual([
      expect.objectContaining({ category: "Food", amount: 20, spent: 10 }),
    ]);

    const dashboard = await request(app)
      .get(`/api/analytics/summary?month=${month}`)
      .set("Authorization", `Bearer ${token}`);
    expect(dashboard.body.data).toMatchObject({
      budget: 80,
      remaining: 65,
      percentUsed: 19,
    });
  });

  it("rejects invalid budgets and limits deletion to the owner", async () => {
    const invalid = await request(app)
      .put("/api/budgets")
      .set("Authorization", `Bearer ${token}`)
      .send({ month: "2026-13", amount: -1 });
    expect(invalid.status).toBe(400);

    const created = await request(app)
      .put("/api/budgets")
      .set("Authorization", `Bearer ${token}`)
      .send({ month, amount: 100 });
    const otherUser = await request(app).post("/api/auth/register").send({
      name: "Another User",
      email: "another@example.com",
      password: "Passw0rd123",
    });

    const forbiddenDelete = await request(app)
      .delete(`/api/budgets/${created.body.data._id}`)
      .set("Authorization", `Bearer ${otherUser.body.token}`);
    expect(forbiddenDelete.status).toBe(404);
  });
});
