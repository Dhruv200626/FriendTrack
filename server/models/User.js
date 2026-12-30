const mongoose = require("mongoose");
const crypto = require("crypto");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    passwordHash: {
      type: String,
      required: true,
      select: false
    },

    friendId: {
      type: String,
      unique: true,
      default: () =>
        "FT-" + crypto.randomBytes(6)
          .toString("hex")
          .toUpperCase()
    },

    profileImage: {
      type: String,
      default: ""
    },

    sessionId: {
      type: String,
      select: false
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("User", userSchema);