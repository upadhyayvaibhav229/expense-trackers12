const router = require("express").Router();
const ctrl = require("../controllers/cron.controller");
const cronAuth = require("../middleware/cronAuth");

router.get("/daily", cronAuth, ctrl.daily);

module.exports = router;
