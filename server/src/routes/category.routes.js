const router = require("express").Router();
const ctrl = require("../controllers/category.controller");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { createSchema } = require("../validators/category.validator");
const { idParamSchema } = require("../validators/common");

router.use(protect);

router.get("/", ctrl.list);
router.post("/", validate(createSchema), ctrl.create);
router.delete("/:id", validate(idParamSchema, "params"), ctrl.remove);

module.exports = router;
