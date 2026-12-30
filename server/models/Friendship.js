const mongoose = require("mongoose");

const friendshipSchema = new mongoose.Schema(
  {
    // User sending the request
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // User receiving the request
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // Prevent duplicate friendships
    pairKey: {
      type: String,
      required: true,
      unique: true
    },

    // Friendship status
    status: {
      type: String,
      enum: ["pending", "accepted"],
      default: "pending"
    },

    // When the request was accepted
    acceptedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Improve friend request queries
friendshipSchema.index({
  sender: 1,
  status: 1
});

friendshipSchema.index({
  receiver: 1,
  status: 1
});

module.exports = mongoose.model(
  "Friendship",
  friendshipSchema
);