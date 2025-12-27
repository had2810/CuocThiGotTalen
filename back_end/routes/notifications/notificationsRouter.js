const express = require("express");
const router = express.Router();
const notificationController = require("../../controllers/notifications/notificationController");

// ===== USER ROUTES =====

// GET /notifications/:userId - Lấy danh sách thông báo
router.get("/:userId", (req, res) => notificationController.getNotifications(req, res));

// GET /notifications/:userId/unread-count - Đếm thông báo chưa đọc
router.get("/:userId/unread-count", (req, res) => notificationController.getUnreadCount(req, res));

// GET /notifications/:userId/broadcasts - Lấy broadcast chưa xem (khi login)
router.get("/:userId/broadcasts", (req, res) => notificationController.getUnseenBroadcasts(req, res));

// PUT /notifications/:id/read - Đánh dấu đã đọc
router.put("/:id/read", (req, res) => notificationController.markAsRead(req, res));

// PUT /notifications/:userId/read-all - Đánh dấu tất cả đã đọc
router.put("/:userId/read-all", (req, res) => notificationController.markAllAsRead(req, res));

// PUT /notifications/:id/seen - Đánh dấu broadcast đã xem
router.put("/:id/seen", (req, res) => notificationController.markBroadcastAsSeen(req, res));

// DELETE /notifications/:id - Xóa thông báo
router.delete("/:id", (req, res) => notificationController.delete(req, res));

// ===== ADMIN ROUTES =====

// POST /notifications/broadcast - Tạo thông báo broadcast (Admin only)
router.post("/broadcast", (req, res) => notificationController.createBroadcast(req, res));

// GET /notifications/broadcast/list - Lấy danh sách broadcast (Admin only)
router.get("/broadcast/list", (req, res) => notificationController.getAllBroadcasts(req, res));

// DELETE /notifications/broadcast/:id - Xóa broadcast (Admin only)
router.delete("/broadcast/:id", (req, res) => notificationController.deleteBroadcast(req, res));

module.exports = router;
