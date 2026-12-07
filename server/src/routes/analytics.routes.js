const router = require("express").Router();
const { protect } = require("../middleware/auth");

router.use(protect); // every route in this file requires a valid JWT

// TODO (you):
// GET /summary           -> dashboard data
// GET /?range=week|month|3months|year -> analytics page data

module.exports = router;
