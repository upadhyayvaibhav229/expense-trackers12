const router = require("express").Router();
const ctrl = require("../controllers/account.controller");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { createSchema, updateSchema } = require("../validators/account.validator");
const { idParamSchema } = require("../validators/common");

router.use(protect);

router.get("/", ctrl.list);
router.post("/", validate(createSchema), ctrl.create);
router.put("/:id", validate(idParamSchema, "params"), validate(updateSchema), ctrl.update);
router.delete("/:id", validate(idParamSchema, "params"), ctrl.remove);

module.exports = router;
