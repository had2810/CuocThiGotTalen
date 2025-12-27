const express = require("express");
const router = express.Router();
const orderController = require("../../controllers/payments/orderController");

// GET /orders - Lấy danh sách đơn hàng
router.get("/", (req, res) => orderController.list(req, res));

// GET /orders/:id - Lấy chi tiết đơn hàng
router.get("/:id", (req, res) => orderController.get(req, res));

// GET /orders/:id/qr-code - Lấy QR code URL của đơn hàng
router.get("/:id/qr-code", (req, res) => orderController.getQRCode(req, res));

// POST /orders - Tạo đơn hàng mới
router.post("/", (req, res) => orderController.create(req, res));

// PUT /orders/:id/status - Cập nhật trạng thái đơn hàng
router.put("/:id/status", (req, res) => orderController.updateStatus(req, res));

// PUT /orders/:id/payment - Cập nhật trạng thái thanh toán
router.put("/:id/payment", (req, res) => orderController.updatePaymentStatus(req, res));

// DELETE /orders/:id - Xóa đơn hàng (soft delete)
router.delete("/:id", (req, res) => orderController.remove(req, res));

// GET /orders/user/:userId - Lấy lịch sử đơn hàng của user
router.get("/user/:userId", (req, res) => orderController.getUserOrders(req, res));

// POST /orders/scan-qr - Quét QR code để đánh dấu đã giao hàng
router.post("/scan-qr", (req, res) => orderController.scanQRCode(req, res));

module.exports = router;
