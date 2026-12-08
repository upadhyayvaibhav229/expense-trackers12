const router = require("express").Router();
const ctrl = require("../controllers/transaction.controller");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const uploadAttachment = require("../middleware/uploadAttachment");
const { createSchema, updateSchema, listQuerySchema } = require("../validators/transaction.validator");
const { idParamSchema } = require("../validators/common");

router.use(protect); // every route requires a valid JWT

router.get("/export", validate(listQuerySchema, "query"), ctrl.exportCsv);
router.get("/", validate(listQuerySchema, "query"), ctrl.list);
router.post("/", uploadAttachment, validate(createSchema), ctrl.create);
router.get("/:id/attachment", validate(idParamSchema, "params"), ctrl.getAttachment);
router.get("/:id", validate(idParamSchema, "params"), ctrl.getOne);
router.put("/:id", validate(idParamSchema, "params"), uploadAttachment, validate(updateSchema), ctrl.update);
router.delete("/:id", validate(idParamSchema, "params"), ctrl.remove);

module.exports = router;
