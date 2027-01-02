const { Server } = require("socket.io");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");

const User = require("./models/User");

// ==========================================
// VERIFY AUTHENTICATED SOCKET USER
// ==========================================

async function authenticatedId(socket) {
  const token = socket.request.cookies?.token;

  if (!token) return null;

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    if (
      typeof decoded.id !== "string" ||
      typeof decoded.sessionId !== "string"
    ) {
      return null;
    }

    const user = await User.exists({
      _id: decoded.id,
      sessionId: decoded.sessionId
    });

    return user ? String(user._id) : null;

  } catch {
    return null;
  }
}

// ==========================================
// INITIALIZE SOCKET.IO
// ==========================================

function setupFriendUpdates(app, server, clientUrl) {

  const origin = new URL(clientUrl).origin;

  const io = new Server(server, {

    path: "/api/socket.io",

    cors: {
      origin,
      credentials: true,
      methods: ["GET", "POST"]
    },

    allowRequest: (req, callback) => {
      callback(null, req.headers.origin === origin);
    },

    maxHttpBufferSize: 16384
  });

  const cookies = cookieParser();

  const room = (id) => {
    return "friends:" + String(id);
  };

  // Parse authentication cookies

  io.use((socket, next) => {
    cookies(socket.request, {}, next);
  });

  // Authenticate socket connection

  io.use(async (socket, next) => {

    const account = await authenticatedId(socket);

    if (!account) {
      return next(new Error("Sign in required"));
    }

    socket.data.account = account;

    next();

  });

  // ==========================================
  // SOCKET CONNECTION
  // ==========================================

  io.on("connection", (socket) => {

    socket.join(room(socket.data.account));

    console.log("Authenticated socket connected");

    // Check whether the session is still valid

    const timer = setInterval(async () => {

      const account = await authenticatedId(socket);

      if (account !== socket.data.account) {
        socket.disconnect(true);
      }

    }, 60000);

    socket.once("disconnect", () => {

      clearInterval(timer);

      console.log("Socket disconnected");

    });

  });

  // ==========================================
  // SEND FRIENDSHIP UPDATES
  // ==========================================

  app.set("friendUpdates", (sender, receiver) => {

    const sockets = new Set();

    for (const id of [sender, receiver]) {

      const members =
        io.sockets.adapter.rooms.get(room(id));

      if (members) {
        for (const member of members) {
          sockets.add(member);
        }
      }

    }

    for (const member of sockets) {

      const socket = io.sockets.sockets.get(member);

      if (!socket) continue;

      authenticatedId(socket).then((id) => {

        if (id !== socket.data.account) {
          return socket.disconnect(true);
        }

        if (socket.connected) {
          socket.emit("friends:changed");
        }

      });

    }

  });

  return io;

}

module.exports = setupFriendUpdates;