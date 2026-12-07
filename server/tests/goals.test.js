const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../src/app");

let mongod;
let token;
let goalId;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  await mongoose.connection.dropDatabase();

  const registered = await request(app).post("/api/auth/register").send({
    name: "Goal User",
    email: "goal@example.com",
    password: "Passw0rd123",
  });
  token = registered.body.token;

  const created = await request(app)
    .post("/api/goals")
    .set("Authorization", `Bearer ${token}`)
    .send({ name: "Emergency fund", targetAmount: 1000, targetDate: "2027-01-01" });
  goalId = created.body.data._id;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe("goal contributions", () => {
  it("adds a contribution to the saved total", async () => {
    const first = await request(app)
      .post(`/api/goals/${goalId}/contributions`)
      .set("Authorization", `Bearer ${token}`)
      .send({ amount: 125, source: "Salary", note: "Monthly savings" });
    const second = await request(app)
      .post(`/api/goals/${goalId}/contributions`)
      .set("Authorization", `Bearer ${token}`)
      .send({ amount: 25 });

    expect(first.status).toBe(200);
    expect(first.body.data.currentAmount).toBe(125);
    expect(first.body.data.contributions[0]).toMatchObject({
      amount: 125,
      source: "Salary",
      note: "Monthly savings",
    });
    expect(second.body.data.currentAmount).toBe(150);
  });

  it("rejects invalid contributions and hides goals owned by someone else", async () => {
    const invalid = await request(app)
      .post(`/api/goals/${goalId}/contributions`)
      .set("Authorization", `Bearer ${token}`)
      .send({ amount: 0 });
    expect(invalid.status).toBe(400);

    const otherUser = await request(app).post("/api/auth/register").send({
      name: "Other Goal User",
      email: "other-goal@example.com",
      password: "Passw0rd123",
    });
    const forbidden = await request(app)
      .post(`/api/goals/${goalId}/contributions`)
      .set("Authorization", `Bearer ${otherUser.body.token}`)
      .send({ amount: 20 });
    expect(forbidden.status).toBe(404);
  });
});
