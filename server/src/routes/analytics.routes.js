const router = require("express").Router();
const ctrl = require("../controllers/analytics.controller");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const {
  dateRangeQuerySchema,
  rangeQuerySchema,
  summaryQuerySchema,
} = require("../validators/analytics.validator");

router.use(protect);

router.get("/", validate(rangeQuerySchema, "query"), ctrl.get);
router.get("/summary", validate(summaryQuerySchema, "query"), ctrl.summary);
router.get("/monthly", validate(dateRangeQuerySchema, "query"), ctrl.monthly);
router.get("/categories", validate(dateRangeQuerySchema, "query"), ctrl.categories);

module.exports = router;
