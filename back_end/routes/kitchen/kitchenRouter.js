const express = require("express");
const router = express.Router();
const kitchenController = require("../../controllers/kitchen/kitchenController");
const { authenticate } = require("../../utils/authHandler");

// All kitchen routes require authentication
router.use(authenticate);

// GET /kitchen/orders - Get all active kitchen orders
router.get("/orders", kitchenController.getActiveOrders);

// GET /kitchen/orders/:status - Get orders by status (Confirmed, Preparing, Ready)
router.get("/orders/:status", kitchenController.getOrdersByStatus);

// PUT /kitchen/orders/:id/status - Update order status
router.put("/orders/:id/status", kitchenController.updateStatus);

// GET /kitchen/stats - Get kitchen statistics
router.get("/stats", kitchenController.getStats);

// GET /kitchen/wait-time - Get estimated wait time
router.get("/wait-time", kitchenController.getWaitTime);

// PUT /kitchen/orders/bulk/status - Bulk update order statuses
router.put("/orders/bulk/status", kitchenController.bulkUpdateStatus);

module.exports = router;
