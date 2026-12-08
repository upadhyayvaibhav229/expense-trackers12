import { timingSafeEqual } from "node:crypto";

function hasExpectedAuthorization(header, secret) {
  if (typeof header !== "string" || !secret) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function getBackendEndpoint(backendUrl) {
  try {
    const url = new URL(backendUrl);
    const localHttp = url.protocol === "http:"
      && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);

    if ((url.protocol !== "https:" && !localHttp)
      || url.username
      || url.password
      || url.search
      || url.hash) {
      return null;
    }

    const basePath = url.pathname.replace(/\/+$/, "");
    url.pathname = basePath.endsWith("/api")
      ? `${basePath}/cron/daily`
      : `${basePath}/api/cron/daily`;
    return url.toString();
  } catch {
    return null;
  }
}

export default async function dailyCron(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const secret = process.env.CRON_SECRET;
  if (!hasExpectedAuthorization(req.headers.authorization, secret)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const endpoint = getBackendEndpoint(process.env.BACKEND_URL || "");
  if (!endpoint) {
    return res.status(503).json({ error: "Cron backend is unavailable" });
  }

  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secret}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      return res.status(502).json({ error: "Cron backend request failed" });
    }

    const result = await response.json();
    return res.status(200).json({
      success: true,
      message: typeof result.message === "string"
        ? result.message
        : "Daily recurring transactions processed",
    });
  } catch (error) {
    const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
    return res
      .status(timedOut ? 504 : 502)
      .json({ error: timedOut ? "Cron backend timed out" : "Cron backend request failed" });
  }
}
