const router = require("express").Router();
const { protect } = require("../middleware/auth");

router.use(protect); // every route in this file requires a valid JWT

// TODO (you):
// GET    /?month=YYYY-MM -> overall + per-category budgets with "spent"
// PUT    /               -> upsert { month, category|null, amount }
// DELETE /:id            -> delete (scoped by user)

module.exports = router;
