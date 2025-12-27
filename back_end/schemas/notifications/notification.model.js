const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false, // Broadcast notification không cần userId
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ["order", "payment", "loyalty", "profile", "chat", "system", "broadcast"],
      required: true,
    },
    // Broadcast notification (gửi tới tất cả user)
    isBroadcast: {
      type: Boolean,
      default: false,
    },
    // Hiển thị dạng dialog khi login
    showAsDialog: {
      type: Boolean,
      default: false,
    },
    // Dữ liệu liên quan (orderId, chatId, etc.)
    relatedData: {
      orderId: String,
      conversationId: String,
      points: Number,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    // Tracking users who have seen broadcast
    seenBy: [{
      userId: mongoose.Schema.Types.ObjectId,
      seenAt: Date
    }]
  },
  {
    timestamps: true,
  }
);

// Index để query nhanh
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });

module.exports = mongoose.model("Notification", notificationSchema);
