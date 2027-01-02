const router = require("express").Router();
const Friendship = require("../models/Friendship");

// Get authenticated user
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");

  const me = req.user?._id ?? req.user?.id;

  if (!me) {
    return res.status(401).json({
      message: "Sign in again.",
    });
  }

  res.locals.me = me;
  next();
});

// Get incoming requests, sent requests and friends
router.get("/", async (req, res, next) => {
  try {
    const me = res.locals.me;

    const rows = await Friendship.find({
      $or: [
        { sender: me },
        { receiver: me },
      ],
      status: {
        $in: ["pending", "accepted"],
      },
    })
      .sort({ updatedAt: -1 })
      .populate("sender receiver", "name friendId")
      .lean();

    const groups = {
      incoming: [],
      sent: [],
      friends: [],
    };

    for (const row of rows) {
      if (!row.sender || !row.receiver) continue;

      const mine =
        String(row.sender._id) === String(me);

      const person = mine
        ? row.receiver
        : row.sender;

      const group =
        row.status === "accepted"
          ? "friends"
          : mine
          ? "sent"
          : "incoming";

      groups[group].push({
        id: row._id,
        name: person.name,
        friendId: person.friendId,
      });
    }

    res.json(groups);
  } catch (err) {
    next(err);
  }
});

// Accept, decline, cancel or remove
router.post("/:id/:action", async (req, res, next) => {
  try {
    const { id, action } = req.params;
    const me = res.locals.me;

    if (!req.is("application/json")) {
      return res.status(415).json({
        message: "Send JSON.",
      });
    }

    const allowedActions = [
      "accept",
      "decline",
      "cancel",
      "remove",
    ];

    if (
      !/^[a-f0-9]{24}$/i.test(id) ||
      !allowedActions.includes(action)
    ) {
      return res.status(400).json({
        message: "Invalid ID or action.",
      });
    }

    const filter = {
      _id: id,
      status: "pending",
    };

    if (action === "remove") {
      filter.status = "accepted";

      filter.$or = [
        { sender: me },
        { receiver: me },
      ];
    } else if (action === "cancel") {
      filter.sender = me;
    } else {
      filter.receiver = me;
    }

    const changed =
      action === "accept"
        ? await Friendship.findOneAndUpdate(
            filter,
            {
              $set: {
                status: "accepted",
                acceptedAt: new Date(),
              },
            }
          )
        : await Friendship.findOneAndDelete(filter);

    if (!changed) {
      return res.status(404).json({
        message: "Action unavailable. Refresh the list.",
      });
    }
    req.app.get("friendUpdates")?.(
  changed.sender,
  changed.receiver
);

    res.json({
      success: true,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;