const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please login first"
      });
    }

    // Verify JWT token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    if (
      typeof decoded.id !== "string" ||
      typeof decoded.sessionId !== "string"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid session"
      });
    }

    // Check user and active session
    const user = await User.findOne({
      _id: decoded.id,
      sessionId: decoded.sessionId
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please login again"
      });
    }

    // Attach verified user to request
    req.user = user;
    req.sessionId = decoded.sessionId;

    next();

  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token"
      });
    }

    next(error);
  }
};

module.exports = protect;