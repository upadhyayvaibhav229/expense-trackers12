const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../src/app");

let mongod;
beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
afterEach(async () => {
  await mongoose.connection.dropDatabase();
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

const creds = { name: "Test User", email: "test@example.com", password: "Passw0rd123" };

describe("auth", () => {
  it("registers a user and never returns the password", async () => {
    const res = await request(app).post("/api/auth/register").send(creds);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe(creds.email);
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it("rejects duplicate email", async () => {
    await request(app).post("/api/auth/register").send(creds);
    const res = await request(app).post("/api/auth/register").send(creds);
    expect(res.status).toBe(409);
  });

  it("rejects weak password / unknown fields", async () => {
    const weak = await request(app).post("/api/auth/register").send({ ...creds, password: "short" });
    expect(weak.status).toBe(400);
    const extra = await request(app).post("/api/auth/register").send({ ...creds, role: "admin" });
    expect(extra.status).toBe(400);
  });

  it("logs in with valid credentials and rejects wrong password", async () => {
    await request(app).post("/api/auth/register").send(creds);
    const ok = await request(app).post("/api/auth/login").send({ email: creds.email, password: creds.password });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();
    const bad = await request(app).post("/api/auth/login").send({ email: creds.email, password: "Wrong1234" });
    expect(bad.status).toBe(401);
  });

  it("blocks NoSQL injection in login", async () => {
    await request(app).post("/api/auth/register").send(creds);
    const res = await request(app).post("/api/auth/login").send({ email: { $gt: "" }, password: { $gt: "" } });
    expect(res.status).toBe(400);
  });

  it("rejects protected route without / with bad token, allows with valid one", async () => {
    const none = await request(app).get("/api/auth/me");
    expect(none.status).toBe(401);
    const bad = await request(app).get("/api/auth/me").set("Authorization", "Bearer nonsense");
    expect(bad.status).toBe(401);
    const reg = await request(app).post("/api/auth/register").send(creds);
    const ok = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${reg.body.token}`);
    expect(ok.status).toBe(200);
    expect(ok.body.user.email).toBe(creds.email);
  });

  it("updates the authenticated user's name, country and currency", async () => {
    const reg = await request(app).post("/api/auth/register").send(creds);
    const token = reg.body.token;
    const updated = await request(app)
      .put("/api/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated User", country: "India", currency: "INR" });

    expect(updated.status).toBe(200);
    expect(updated.body.user).toMatchObject({
      name: "Updated User",
      country: "India",
      currency: "INR",
    });

    const current = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(current.body.user).toMatchObject({ country: "India", currency: "INR" });
  });

  it("rejects invalid profile updates", async () => {
    const reg = await request(app).post("/api/auth/register").send(creds);
    const res = await request(app)
      .put("/api/auth/me")
      .set("Authorization", `Bearer ${reg.body.token}`)
      .send({ name: "A", country: "India", currency: "INR" });
    expect(res.status).toBe(400);
  });
});
