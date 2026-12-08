const multer = require("multer");
const ApiError = require("../utils/ApiError");

const allowedTypes = new Set(["image/png", "image/jpeg", "application/pdf"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 20,
    parts: 21,
    fieldSize: 64 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      return callback(new ApiError(400, "Only PNG, JPEG, and PDF attachments are allowed"));
    }
    callback(null, true);
  },
});

module.exports = upload.single("attachment");
