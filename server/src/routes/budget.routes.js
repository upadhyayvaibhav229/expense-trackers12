const router = require("express").Router();
const ctrl = require("../controllers/budget.controller");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { getQuerySchema, upsertSchema } = require("../validators/budget.validator");
const { idParamSchema } = require("../validators/common");

router.use(protect);

router.get("/", validate(getQuerySchema, "query"), ctrl.get);
router.put("/", validate(upsertSchema), ctrl.upsert);
router.delete("/:id", validate(idParamSchema, "params"), ctrl.remove);

module.exports = router;
