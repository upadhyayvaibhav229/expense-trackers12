const mongoose = require("mongoose");
const connectDB = require("../config/db");
const { processRecurring } = require("./recurring");

async function run() {
  await connectDB();
  try {
    await processRecurring();
    console.log("Recurring transaction processing completed");
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((error) => {
  console.error("Recurring transaction job failed", error);
  process.exitCode = 1;
});
