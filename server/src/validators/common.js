const { z } = require("zod");

exports.objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");
exports.idParamSchema = z.object({ id: exports.objectId }).strict();
