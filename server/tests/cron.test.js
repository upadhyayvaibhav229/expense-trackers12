process.env.CRON_SECRET = "test-cron-secret";

jest.mock("../src/jobs/recurring", () => ({
  processRecurring: jest.fn(),
}));

const request = require("supertest");
const { processRecurring } = require("../src/jobs/recurring");
const app = require("../src/app");

describe("daily cron route", () => {
  beforeEach(() => {
    processRecurring.mockReset().mockResolvedValue(undefined);
  });

  it("rejects requests without the configured bearer secret", async () => {
    const response = await request(app).get("/api/cron/daily");

    expect(response.status).toBe(401);
    expect(processRecurring).not.toHaveBeenCalled();
  });

  it("runs the existing recurring operation for an authorized request", async () => {
    const response = await request(app)
      .get("/api/cron/daily")
      .set("Authorization", "Bearer test-cron-secret");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: "Daily recurring transactions processed" });
    expect(processRecurring).toHaveBeenCalledTimes(1);
    expect(processRecurring).toHaveBeenCalledWith();
  });
});
