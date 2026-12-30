const express = require("express");
const { rateLimit } = require("express-rate-limit");

const router = express.Router();

const {
  registerUser,
  loginUser,
  getProfile,
  logoutUser
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

// Limit authentication attempts
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later."
  }
});

// Require JSON for POST requests
router.use((req, res, next) => {
  if (req.method === "POST" && !req.is("application/json")) {
    return res.status(415).json({
      message: "Content-Type must be application/json"
    });
  }

  res.set("Cache-Control", "no-store");
  next();
});

// Public routes
router.post("/register", authLimiter, registerUser);
router.post("/login", authLimiter, loginUser);

// Protected routes
router.get("/me", protect, getProfile);
router.post("/logout", protect, logoutUser);

module.exports = router;