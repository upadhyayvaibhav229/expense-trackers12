const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const mongoSanitize = require("express-mongo-sanitize");
const { clientOrigins, nodeEnv } = require("./config/env");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// One reverse proxy (Nginx) sits in front: use the real client IP for rate limiting
app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => {
      // allow same-origin / curl (no Origin header) and the whitelisted frontends only
      if (!origin || clientOrigins.includes(origin)) return cb(null, true);
      cb(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "100kb" }));
app.use(mongoSanitize()); // strips keys starting with "$" or containing "."
if (nodeEnv !== "test") app.use(morgan("dev"));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// ---- Routes ----
app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/transactions", require("./routes/transaction.routes"));
app.use("/api/categories", require("./routes/category.routes"));
app.use("/api/accounts", require("./routes/account.routes"));
app.use("/api/budgets", require("./routes/budget.routes"));
app.use("/api/goals", require("./routes/goal.routes"));
app.use("/api/analytics", require("./routes/analytics.routes"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
