const router = require("express").Router();
const ctrl = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { authLimiter } = require("../middleware/rateLimiter");
const { registerSchema, loginSchema, profileSchema } = require("../validators/auth.validator");

router.post("/register", authLimiter, validate(registerSchema), ctrl.register);
router.post("/login", authLimiter, validate(loginSchema), ctrl.login);
router.post("/logout", protect, ctrl.logout);
router.get("/me", protect, ctrl.me);
router.put("/me", protect, validate(profileSchema), ctrl.updateProfile);

module.exports = router;
