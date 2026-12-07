const router = require("express").Router();
const ctrl = require("../controllers/transaction.controller");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { createSchema, updateSchema, listQuerySchema } = require("../validators/transaction.validator");
const { idParamSchema } = require("../validators/common");

router.use(protect); // every route requires a valid JWT

// TODO (you): GET /export  -> declare it BEFORE "/:id"
router.get("/", validate(listQuerySchema, "query"), ctrl.list);
router.post("/", validate(createSchema), ctrl.create);
router.get("/:id", validate(idParamSchema, "params"), ctrl.getOne);
router.put("/:id", validate(idParamSchema, "params"), validate(updateSchema), ctrl.update);
router.delete("/:id", validate(idParamSchema, "params"), ctrl.remove);

module.exports = router;
