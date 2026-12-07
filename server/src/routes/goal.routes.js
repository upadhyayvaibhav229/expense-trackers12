const router = require("express").Router();
const ctrl = require("../controllers/goal.controller");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { createSchema, updateSchema, contributionSchema } = require("../validators/goal.validator");
const { idParamSchema } = require("../validators/common");

router.use(protect);

router.get("/", ctrl.list);
router.post("/", validate(createSchema), ctrl.create);
router.post("/:id/contributions", validate(idParamSchema, "params"), validate(contributionSchema), ctrl.contribute);
router.put("/:id", validate(idParamSchema, "params"), validate(updateSchema), ctrl.update);
router.delete("/:id", validate(idParamSchema, "params"), ctrl.remove);

module.exports = router;
