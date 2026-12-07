const app = require("./app");
const connectDB = require("./config/db");
const { port } = require("./config/env");

(async () => {
  await connectDB();
  // TODO (you): start the recurring-transaction job here (see src/jobs/recurring.js)
  app.listen(port, () => console.log(`API listening on :${port}`));
})().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});
