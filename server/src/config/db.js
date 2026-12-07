const mongoose = require("mongoose");
const { mongoUri } = require("./env");

module.exports = async function connectDB(uri = mongoUri) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  console.log("MongoDB connected");
};
