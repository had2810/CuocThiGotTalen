const notificationService = require("../../services/notifications/notificationService");
const { Response } = require("../../utils/responseHandler");

const notificationController = {
  // Lấy danh sách thông báo
  getNotifications: async (req, res) => {
    try {
      const { userId } = req.params;
      const { page, limit, unreadOnly } = req.query;

      const result = await notificationService.getByUserId(userId, {
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 20,
        unreadOnly: unreadOnly === "true",
      });

      return Response(res, 200, true, result);
    } catch (error) {
      console.error("Error getting notifications:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Đếm thông báo chưa đọc
  getUnreadCount: async (req, res) => {
    try {
      const { userId } = req.params;
      const count = await notificationService.getUnreadCount(userId);
      return Response(res, 200, true, { count });
    } catch (error) {
      console.error("Error getting unread count:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Đánh dấu đã đọc
  markAsRead: async (req, res) => {
    try {
      const { id } = req.params;
      const { userId } = req.body;

      const notification = await notificationService.markAsRead(id, userId);
      if (!notification) {
        return Response(res, 404, false, { message: "Notification not found" });
      }

      return Response(res, 200, true, notification);
    } catch (error) {
      console.error("Error marking notification as read:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Đánh dấu tất cả đã đọc
  markAllAsRead: async (req, res) => {
    try {
      const { userId } = req.params;
      await notificationService.markAllAsRead(userId);
      return Response(res, 200, true, { message: "All notifications marked as read" });
    } catch (error) {
      console.error("Error marking all as read:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Xóa thông báo
  delete: async (req, res) => {
    try {
      const { id } = req.params;
      const { userId } = req.body;

      await notificationService.delete(id, userId);
      return Response(res, 200, true, { message: "Notification deleted" });
    } catch (error) {
      console.error("Error deleting notification:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // ===== ADMIN: Tạo thông báo broadcast =====
  createBroadcast: async (req, res) => {
    try {
      const { title, message, showAsDialog } = req.body;

      if (!title || !message) {
        return Response(res, 400, false, { message: "Title and message are required" });
      }

      const notification = await notificationService.createBroadcast({
        title,
        message,
        showAsDialog: showAsDialog || false
      });

      return Response(res, 201, true, {
        message: "Broadcast notification created",
        notification
      });
    } catch (error) {
      console.error("Error creating broadcast:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // ===== ADMIN: Lấy danh sách broadcast =====
  getAllBroadcasts: async (req, res) => {
    try {
      const { page, limit } = req.query;

      const result = await notificationService.getAllBroadcasts({
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 20,
      });

      return Response(res, 200, true, result);
    } catch (error) {
      console.error("Error getting broadcasts:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // ===== ADMIN: Xóa broadcast =====
  deleteBroadcast: async (req, res) => {
    try {
      const { id } = req.params;
      await notificationService.deleteBroadcast(id);
      return Response(res, 200, true, { message: "Broadcast deleted" });
    } catch (error) {
      console.error("Error deleting broadcast:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // ===== USER: Lấy broadcast chưa xem khi login =====
  getUnseenBroadcasts: async (req, res) => {
    try {
      const { userId } = req.params;
      const broadcasts = await notificationService.getUnseenBroadcasts(userId);
      return Response(res, 200, true, broadcasts);
    } catch (error) {
      console.error("Error getting unseen broadcasts:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // ===== USER: Đánh dấu đã xem broadcast =====
  markBroadcastAsSeen: async (req, res) => {
    try {
      const { id } = req.params;
      const { userId } = req.body;

      await notificationService.markBroadcastAsSeen(id, userId);
      return Response(res, 200, true, { message: "Broadcast marked as seen" });
    } catch (error) {
      console.error("Error marking broadcast as seen:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },
};

module.exports = notificationController;
