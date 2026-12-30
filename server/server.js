// ==========================================
// IMPORT REQUIRED PACKAGES
// ==========================================

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const cookieParser = require("cookie-parser");
const { Server } = require("socket.io");

// Load environment variables
dotenv.config();

// ==========================================
// IMPORT DATABASE AND ROUTES
// ==========================================

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const friendRoutes = require("./routes/friendRoutes");

// ==========================================
// INITIALIZE EXPRESS SERVER
// ==========================================

const app = express();

const server = http.createServer(app);

const PORT = process.env.PORT || 5000;

const CLIENT_URL =
  process.env.CLIENT_URL || "http://localhost:5173";

// ==========================================
// CORS CONFIGURATION
// ==========================================

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
    methods: [
      "GET",
      "POST",
      "PUT",
      "DELETE",
      "PATCH"
    ],
    allowedHeaders: [
      "Content-Type",
      "Authorization"
    ]
  })
);

// ==========================================
// MIDDLEWARE
// ==========================================

// Parse JSON data
app.use(express.json({ limit: "20kb" }));

// Parse form data
app.use(express.urlencoded({
  extended: true,
  limit: "20kb"
}));

// Parse authentication cookies
app.use(cookieParser());

// Disable Express identification header
app.disable("x-powered-by");

// ==========================================
// SOCKET.IO CONFIGURATION
// ==========================================

const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"],
    credentials: true
  }
});

// ==========================================
// HOME API
// ==========================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to FriendTrack API",
    status: "Server Running",
    version: "1.0.0"
  });
});

// ==========================================
// API ROUTES
// ==========================================

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/friends", friendRoutes);

// Future routes
// app.use("/api/friends", friendRoutes);
// app.use("/api/location", locationRoutes);
// app.use("/api/users", userRoutes);

// ==========================================
// SOCKET.IO CONNECTION
// ==========================================

io.on("connection", (socket) => {

  console.log("Socket connected:", socket.id);

  // Authenticated location sharing
  // will be implemented in a future phase.

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });

});

// ==========================================
// HANDLE INVALID API ROUTES
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found"
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {

  if (res.headersSent) {
    return next(err);
  }

  console.error("Server Error:", err.name);

  const status = err.status || 500;

  return res.status(status).json({
    success: false,
    message:
      status === 400
        ? "Invalid request"
        : status === 413
        ? "Request too large"
        : "Internal server error"
  });

});

// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {
  try {

    // Check MongoDB configuration
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in .env");
    }

    // Check JWT configuration
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing in .env");
    }

    // Connect MongoDB
    await connectDB();

    // Start backend
    server.listen(PORT, () => {

      console.log("====================================");
      console.log("     FRIENDTRACK BACKEND SERVER     ");
      console.log("====================================");
      console.log("MongoDB        : Connected");
      console.log("Authentication : Routes Loaded");
      console.log("Cookie Parser  : Enabled");
      console.log("Socket.IO      : Initialized");
      console.log(`Backend        : http://localhost:${PORT}`);
      console.log(`Frontend       : ${CLIENT_URL}`);
      console.log("====================================");

    });

  } catch (error) {

    console.error("Server startup failed:", error.message);

    process.exit(1);

  }
};

startServer();
