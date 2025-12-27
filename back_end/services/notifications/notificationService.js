const Notification = require("../../schemas/notifications/notification.model");

const notificationService = {
  // Tạo thông báo mới
  create: async ({ userId, title, message, type, relatedData = {} }) => {
    const notification = await Notification.create({
      userId,
      title,
      message,
      type,
      relatedData,
    });
    
    // Gửi realtime qua socket.io
    try {
      const { getIO } = require("../../socket");
      const io = getIO();
      
      io.to(`user_${userId}`).emit("new_notification", {
        notification: notification.toJSON(),
        unreadCount: await notificationService.getUnreadCount(userId)
      });
      
      console.log(`📬 Notification sent to user ${userId}: ${title}`);
    } catch (error) {
      console.log(`⚠️ Socket not available, notification created but not sent real-time`);
    }
    
    return notification;
  },

  // Lấy danh sách thông báo của user
  getByUserId: async (userId, { page = 1, limit = 20, unreadOnly = false } = {}) => {
    const filter = { userId, isDeleted: false };
    if (unreadOnly) filter.isRead = false;

    const skip = (page - 1) * limit;
    
    const [notifications, total] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(filter),
    ]);

    return {
      notifications,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      unreadCount: await Notification.countDocuments({ userId, isRead: false, isDeleted: false }),
    };
  },

  // Đánh dấu đã đọc
  markAsRead: async (notificationId, userId) => {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, userId, isDeleted: false },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    return notification;
  },

  // Đánh dấu tất cả đã đọc
  markAllAsRead: async (userId) => {
    await Notification.updateMany(
      { userId, isRead: false, isDeleted: false },
      { isRead: true, readAt: new Date() }
    );
    return true;
  },

  // Xóa thông báo
  delete: async (notificationId, userId) => {
    await Notification.findOneAndUpdate(
      { _id: notificationId, userId },
      { isDeleted: true }
    );
    return true;
  },

  // Đếm thông báo chưa đọc
  getUnreadCount: async (userId) => {
    return await Notification.countDocuments({ userId, isRead: false, isDeleted: false });
  },

  // Helper: Tạo thông báo thanh toán thành công
  createPaymentNotification: async (userId, orderCode, amount) => {
    return await notificationService.create({
      userId,
      title: "Thanh toán thành công",
      message: `Đơn hàng ${orderCode} đã được thanh toán thành công ${amount.toLocaleString('vi-VN')}đ. Vui lòng kiểm tra email để nhận mã QR lấy hàng.`,
      type: "payment",
      relatedData: { orderId: orderCode },
    });
  },

  // Helper: Tạo thông báo cộng điểm
  createLoyaltyNotification: async (userId, points, totalPoints) => {
    return await notificationService.create({
      userId,
      title: "Nhận điểm tích lũy",
      message: `Bạn đã nhận được ${points} điểm tích lũy từ đơn hàng. Tổng điểm hiện tại: ${totalPoints} điểm.`,
      type: "loyalty",
      relatedData: { points },
    });
  },

  // Helper: Tạo thông báo đơn hàng
  createOrderNotification: async (userId, orderCode, status) => {
    const statusMessages = {
      Confirmed: "Đơn hàng đã được xác nhận và đang được chuẩn bị.",
      Delivered: "Đơn hàng đã được giao thành công. Cảm ơn bạn đã mua hàng!",
      Cancelled: "Đơn hàng đã bị hủy. Vui lòng liên hệ nếu có thắc mắc.",
    };

    return await notificationService.create({
      userId,
      title: `Cập nhật đơn hàng ${orderCode}`,
      message: statusMessages[status] || `Trạng thái đơn hàng: ${status}`,
      type: "order",
      relatedData: { orderId: orderCode },
    });
  },

  // Helper: Tạo thông báo tin nhắn mới
  createChatNotification: async (userId, senderName, message, conversationId) => {
    return await notificationService.create({
      userId,
      title: `Tin nhắn mới từ ${senderName}`,
      message: message.length > 50 ? message.substring(0, 50) + "..." : message,
      type: "chat",
      relatedData: { conversationId },
    });
  },

  // Helper: Tạo thông báo cập nhật profile
  createProfileNotification: async (userId, message) => {
    return await notificationService.create({
      userId,
      title: "Cập nhật thông tin",
      message,
      type: "profile",
    });
  },

  // ===== BROADCAST NOTIFICATIONS =====
  
  // Tạo thông báo broadcast (admin)
  createBroadcast: async ({ title, message, showAsDialog }) => {
    const notification = await Notification.create({
      title,
      message,
      type: "broadcast",
      isBroadcast: true,
      showAsDialog: showAsDialog || false,
      seenBy: []
    });

    console.log(`📢 Broadcast notification created: ${title}`);
    console.log(`📢 showAsDialog: ${showAsDialog}`);
    console.log(`📢 Broadcast will be shown on next user login`);
    
    return notification;
  },

  // Lấy danh sách broadcast (admin)
  getAllBroadcasts: async ({ page = 1, limit = 20 } = {}) => {
    const skip = (page - 1) * limit;
    
    const [broadcasts, total] = await Promise.all([
      Notification.find({
        isBroadcast: true,
        isDeleted: false
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments({
        isBroadcast: true,
        isDeleted: false
      }),
    ]);

    return {
      broadcasts,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  },

  // Xóa broadcast (admin)
  deleteBroadcast: async (notificationId) => {
    const notification = await Notification.findById(notificationId);
    if (!notification || !notification.isBroadcast) {
      throw new Error("Broadcast not found");
    }

    notification.isDeleted = true;
    await notification.save();
    return notification;
  },

  // Lấy broadcast chưa xem (user login)
  getUnseenBroadcasts: async (userId) => {
    const broadcasts = await Notification.find({
      isBroadcast: true,
      isDeleted: false,
      showAsDialog: true,
      "seenBy.userId": { $ne: userId }
    }).sort({ createdAt: -1 });

    return broadcasts;
  },

  // Đánh dấu broadcast đã xem
  markBroadcastAsSeen: async (notificationId, userId) => {
    const notification = await Notification.findById(notificationId);
    if (!notification) {
      throw new Error("Notification not found");
    }

    // Check if already seen
    const alreadySeen = notification.seenBy.some(
      item => item.userId.toString() === userId.toString()
    );

    if (!alreadySeen) {
      notification.seenBy.push({
        userId,
        seenAt: new Date()
      });
      await notification.save();
    }

    return notification;
  },
};

module.exports = notificationService;
