import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import dailyCron from "../../api/cron/daily.js";

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
      return this;
    },
  };
}

describe("Vercel daily cron function", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", "test-cron-secret");
    vi.stubEnv("BACKEND_URL", "https://expense-api.example.test/api");
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("rejects unauthorized requests without calling the backend", async () => {
    const res = createResponse();

    await dailyCron({ method: "GET", headers: {} }, res);

    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("forwards the secret over HTTPS and returns a safe success response", async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ message: "Daily recurring transactions processed" }),
    });
    const res = createResponse();

    await dailyCron({
      method: "GET",
      headers: { authorization: "Bearer test-cron-secret" },
    }, res);

    expect(fetch).toHaveBeenCalledWith(
      "https://expense-api.example.test/api/cron/daily",
      expect.objectContaining({
        method: "GET",
        headers: {
          Authorization: "Bearer test-cron-secret",
          Accept: "application/json",
        },
      })
    );
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: "Daily recurring transactions processed",
    });
  });

  it("does not expose backend error bodies", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => "sensitive backend details",
    });
    const res = createResponse();

    await dailyCron({
      method: "GET",
      headers: { authorization: "Bearer test-cron-secret" },
    }, res);

    expect(res.statusCode).toBe(502);
    expect(res.body).toEqual({ error: "Cron backend request failed" });
    expect(JSON.stringify(res.body)).not.toContain("sensitive");
  });

  it("handles backend network failures without exposing the error", async () => {
    fetch.mockRejectedValue(new Error("network detail with secret"));
    const res = createResponse();

    await dailyCron({
      method: "GET",
      headers: { authorization: "Bearer test-cron-secret" },
    }, res);

    expect(res.statusCode).toBe(502);
    expect(res.body).toEqual({ error: "Cron backend request failed" });
    expect(JSON.stringify(res.body)).not.toContain("secret");
  });

  it("rejects non-GET requests", async () => {
    const res = createResponse();

    await dailyCron({ method: "POST", headers: {} }, res);

    expect(res.statusCode).toBe(405);
    expect(res.headers.Allow).toBe("GET");
    expect(fetch).not.toHaveBeenCalled();
  });
});
