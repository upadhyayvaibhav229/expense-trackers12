const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const Account = require("../src/models/Account");
const app = require("../src/app");

let mongod;
let token;
let accountId;

const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  const registered = await request(app).post("/api/auth/register").send({
    name: "Attachment User",
    email: "attachment@example.com",
    password: "Passw0rd123",
  });
  token = registered.body.token;
  const account = await Account.findOne({ user: registered.body.user.id });
  accountId = String(account._id);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe("transaction attachments", () => {
  it("stores, hides, and returns attachment bytes only to the transaction owner", async () => {
    const created = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${token}`)
      .field("type", "expense")
      .field("amount", "12.5")
      .field("category", "Food")
      .field("account", accountId)
      .field("note", "Receipt")
      .attach("attachment", png, { filename: "receipt.png", contentType: "image/png" });

    expect(created.status).toBe(201);
    expect(created.body.data.attachment).toMatchObject({
      filename: "receipt.png",
      contentType: "image/png",
      size: png.length,
    });
    expect(created.body.data.attachment.data).toBeUndefined();

    const downloaded = await request(app)
      .get(`/api/transactions/${created.body.data._id}/attachment`)
      .set("Authorization", `Bearer ${token}`)
      .buffer(true)
      .parse((response, callback) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => callback(null, Buffer.concat(chunks)));
      });

    expect(downloaded.status).toBe(200);
    expect(downloaded.headers["content-type"]).toMatch(/image\/png/);
    expect(downloaded.body).toEqual(png);

    const otherUser = await request(app).post("/api/auth/register").send({
      name: "Other User",
      email: "other-attachment@example.com",
      password: "Passw0rd123",
    });
    const denied = await request(app)
      .get(`/api/transactions/${created.body.data._id}/attachment`)
      .set("Authorization", `Bearer ${otherUser.body.token}`);
    expect(denied.status).toBe(404);
  });

  it("rejects a file whose content does not match its declared type", async () => {
    const response = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${token}`)
      .field("type", "expense")
      .field("amount", "12.5")
      .field("category", "Food")
      .field("account", accountId)
      .attach("attachment", Buffer.from("not a png"), {
        filename: "receipt.png",
        contentType: "image/png",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/content does not match/i);
  });

  it("removes an existing attachment when requested during an edit", async () => {
    const created = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${token}`)
      .field("type", "expense")
      .field("amount", "12.5")
      .field("category", "Food")
      .field("account", accountId)
      .attach("attachment", png, { filename: "receipt.png", contentType: "image/png" });

    const updated = await request(app)
      .put(`/api/transactions/${created.body.data._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ removeAttachment: true });

    expect(updated.status).toBe(200);
    expect(updated.body.data.attachment).toBeUndefined();

    const download = await request(app)
      .get(`/api/transactions/${created.body.data._id}/attachment`)
      .set("Authorization", `Bearer ${token}`);
    expect(download.status).toBe(404);
  });

  it("rejects files larger than 5 MB", async () => {
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 1, 1);
    const response = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${token}`)
      .field("type", "expense")
      .field("amount", "12.5")
      .field("category", "Food")
      .field("account", accountId)
      .attach("attachment", oversized, {
        filename: "large.png",
        contentType: "image/png",
      });

    expect(response.status).toBe(413);
    expect(response.body.message).toMatch(/5 MB or smaller/i);
  });
});
