const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../src/app");
const Transaction = require("../src/models/Transaction");

let mongod;
let auth;
let account;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
beforeEach(async () => {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name: "Test User", email: "fix@example.com", password: "Passw0rd123" });
  auth = { Authorization: `Bearer ${res.body.token}` };
  account = (await request(app).get("/api/accounts").set(auth)).body.data[0]._id;
});
afterEach(async () => {
  await mongoose.connection.dropDatabase();
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

const body = (extra) => ({ type: "expense", amount: 100, category: "Rent", account, date: "2099-01-15", ...extra });
const create = async (extra) =>
  (await request(app).post("/api/transactions").set(auth).send(body(extra))).body.data;
const update = (id, data) => request(app).put(`/api/transactions/${id}`).set(auth).send(data);

describe("editing a repeating transaction", () => {
  const repeating = { isRecurring: true, recurrence: "monthly" };
  const later = new Date("2099-05-15T00:00:00.000Z");

  async function createAdvanced() {
    const tx = await create(repeating);
    await Transaction.updateOne({ _id: tx._id }, { $set: { nextRunDate: later } });
    return tx;
  }

  it("keeps the schedule when date and recurrence are unchanged", async () => {
    const tx = await createAdvanced();
    const res = await update(tx._id, body({ ...repeating, amount: 200 }));
    expect(res.status).toBe(200);
    expect(res.body.data.nextRunDate).toBe(later.toISOString());
  });

  it("recalculates the schedule when the recurrence changes", async () => {
    const tx = await createAdvanced();
    const res = await update(tx._id, body({ isRecurring: true, recurrence: "weekly" }));
    expect(res.body.data.nextRunDate).toBe("2099-01-22T00:00:00.000Z");
  });

  it("recalculates the schedule when the date changes", async () => {
    const tx = await createAdvanced();
    const res = await update(tx._id, body({ ...repeating, date: "2099-02-10" }));
    expect(res.body.data.nextRunDate).toBe("2099-03-10T00:00:00.000Z");
  });

  it("ignores recurrence on a non-repeating transaction", async () => {
    const tx = await create();
    const res = await update(tx._id, { recurrence: "daily" });
    expect(res.status).toBe(200);
    expect(res.body.data.recurrence).toBeUndefined();
  });
});

describe("CSV export", () => {
  const exportCsv = (query) => request(app).get(`/api/transactions/export${query}`).set(auth);

  it("rejects bad filters with 400", async () => {
    expect((await exportCsv("?account=abc")).status).toBe(400);
    expect((await exportCsv("?search=a&search=b")).status).toBe(400);
  });

  it("still exports every row, not just one page", async () => {
    for (let i = 0; i < 12; i += 1) await create();
    const res = await exportCsv("");
    expect(res.status).toBe(200);
    expect(res.text.split("\n")).toHaveLength(13);
  });
});

describe("rate limit behind a proxy", () => {
  it("trusts exactly one proxy", () => {
    expect(app.get("trust proxy")).toBe(1);
  });
});
