const User = require("../models/User");
const Friendship = require("../models/Friendship");

// ==========================================
// GENERATE UNIQUE FRIENDSHIP KEY
// ==========================================

const generatePairKey = (user1, user2) => {

  return [
    user1.toString(),
    user2.toString()
  ]
    .sort()
    .join("_");

};

// ==========================================
// SEARCH USER BY FRIEND ID
// GET /api/friends/search/:friendId
// ==========================================

const searchUser = async (req, res) => {

  try {

    const friendId = req.params.friendId
      .trim()
      .toUpperCase();

    const currentUserId = req.user._id;

    // Validate Friend ID
    if (!/^FT-[A-F0-9]{12}$/.test(friendId)) {

      return res.status(400).json({
        success: false,
        message: "Invalid Friend ID format"
      });

    }

    // Search user
    const user = await User.findOne({
      friendId
    }).select("name friendId profileImage");

    if (!user) {

      return res.status(404).json({
        success: false,
        message: "User not found"
      });

    }

    // Prevent searching yourself
    if (user._id.equals(currentUserId)) {

      return res.status(400).json({
        success: false,
        message: "This is your own Friend ID"
      });

    }

    // Generate friendship key
    const pairKey = generatePairKey(
      currentUserId,
      user._id
    );

    // Check existing relationship
    const friendship = await Friendship.findOne({
      pairKey
    });

    let relationship = "none";

    if (friendship) {

      if (friendship.status === "accepted") {

        relationship = "friends";

      } else if (
        friendship.sender.equals(currentUserId)
      ) {

        relationship = "request_sent";

      } else {

        relationship = "request_received";

      }

    }

    return res.status(200).json({
      success: true,
      user: {
        name: user.name,
        friendId: user.friendId,
        profileImage: user.profileImage
      },
      relationship
    });

  } catch (error) {

    console.error("Search Error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Unable to search user"
    });

  }

};

// ==========================================
// SEND FRIEND REQUEST
// POST /api/friends/request
// ==========================================

const sendFriendRequest = async (req, res) => {

  try {

    const { friendId } = req.body || {};

    const senderId = req.user._id;

    // Validate Friend ID
    if (
      typeof friendId !== "string" ||
      !/^FT-[A-F0-9]{12}$/.test(
        friendId.trim().toUpperCase()
      )
    ) {

      return res.status(400).json({
        success: false,
        message: "Enter a valid Friend ID"
      });

    }

    // Find receiver
    const receiver = await User.findOne({
      friendId: friendId.trim().toUpperCase()
    });

    if (!receiver) {

      return res.status(404).json({
        success: false,
        message: "User not found"
      });

    }

    // Prevent self request
    if (receiver._id.equals(senderId)) {

      return res.status(400).json({
        success: false,
        message: "You cannot add yourself"
      });

    }

    // Generate unique friendship key
    const pairKey = generatePairKey(
      senderId,
      receiver._id
    );

    // Check existing friendship
    const existingFriendship =
      await Friendship.findOne({
        pairKey
      });

    if (existingFriendship) {

      if (existingFriendship.status === "accepted") {

        return res.status(409).json({
          success: false,
          message: "Already friends"
        });

      }

      return res.status(409).json({
        success: false,
        message: "Friend request already pending"
      });

    }

    // Save friend request
    const request = await Friendship.create({
      sender: senderId,
      receiver: receiver._id,
      pairKey,
      status: "pending"
    });
    // Send real-time notification

req.app.get("friendUpdates")?.(
  request.sender,
  request.receiver
);

    return res.status(201).json({
      success: true,
      message: "Friend request sent successfully",
      request: {
        id: request._id,
        status: request.status,
        createdAt: request.createdAt
      }
    });

  } catch (error) {

    if (error.code === 11000) {

      return res.status(409).json({
        success: false,
        message: "Friend request already exists"
      });

    }

    console.error("Friend Request Error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Unable to send friend request"
    });

  }

};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  searchUser,
  sendFriendRequest
};