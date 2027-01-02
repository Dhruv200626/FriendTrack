const express = require("express");

const { rateLimit } = require("express-rate-limit");

const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  searchUser,
  sendFriendRequest
} = require("../controllers/friendController");

// All friend routes require authentication
router.use(protect);

// Limit repeated requests
const friendLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  keyGenerator: (req) => req.user._id.toString(),
  message: {
    success: false,
    message: "Too many requests. Try again later."
  }
});

// Search user
router.get(
  "/search/:friendId",
  friendLimiter,
  searchUser
);

// Send friend request
router.post(
  "/request",
  friendLimiter,
  sendFriendRequest
);
router.use(
  "/connections",
  protect,
  require("./connections")
);

module.exports = router;