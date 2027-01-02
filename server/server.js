// ==========================================
// IMPORT REQUIRED PACKAGES
// ==========================================

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const cookieParser = require("cookie-parser");

dotenv.config();

// ==========================================
// IMPORT DATABASE AND ROUTES
// ==========================================

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");

const friendRoutes = require("./routes/friendRoutes");

const setupFriendUpdates = require("./friendUpdates");

// ==========================================
// INITIALIZE EXPRESS SERVER
// ==========================================

const app = express();

const server = http.createServer(app);

const PORT = process.env.PORT || 5000;

const CLIENT_URL = new URL(
  process.env.CLIENT_URL || "http://localhost:5173"
).origin;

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

app.use(
  express.json({
    limit: "20kb"
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "20kb"
  })
);

app.use(cookieParser());

app.disable("x-powered-by");

// ==========================================
// SOCKET.IO INITIALIZATION
// ==========================================

setupFriendUpdates(
  app,
  server,
  CLIENT_URL
);

// ==========================================
// HOME API
// ==========================================

app.get("/", (req, res) => {

  res.status(200).json({
    success: true,
    message: "Welcome to FriendTrack API",
    status: "Server Running",
    version: "1.1.0",
    socketIO: "Enabled"
  });

});

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

app.use("/api/friends", friendRoutes);

// ==========================================
// HANDLE INVALID ROUTES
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

    if (!process.env.MONGO_URI) {
      throw new Error(
        "MONGO_URI is missing in .env"
      );
    }

    if (!process.env.JWT_SECRET) {
      throw new Error(
        "JWT_SECRET is missing in .env"
      );
    }

    await connectDB();

    server.listen(PORT, () => {

      console.log("====================================");
      console.log("     FRIENDTRACK BACKEND SERVER     ");
      console.log("====================================");
      console.log("MongoDB        : Connected");
      console.log("Authentication : Enabled");
      console.log("Cookie Parser  : Enabled");
      console.log("Socket.IO      : Enabled");
      console.log("Notifications  : Enabled");
      console.log(`Backend        : http://localhost:${PORT}`);
      console.log(`Frontend       : ${CLIENT_URL}`);
      console.log("====================================");

    });

  } catch (error) {

    console.error(
      "Server startup failed:",
      error.message
    );

    process.exit(1);

  }

};

startServer();