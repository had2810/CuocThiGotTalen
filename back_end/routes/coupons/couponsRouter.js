const express = require("express");
const router = express.Router();
const couponController = require("../../controllers/coupons/couponController");

// ===== ADMIN ROUTES =====

// Get all coupons (with pagination & filters)
router.get("/", couponController.list);

// Get coupon by ID
router.get("/:id", couponController.get);

// Create new coupon
router.post("/", couponController.create);

// Update coupon
router.put("/:id", couponController.update);

// Delete coupon (soft delete)
router.delete("/:id", couponController.remove);

// Toggle coupon active status
router.patch("/:id/toggle-status", couponController.toggleStatus);

// Get coupon statistics
router.get("/:id/stats", couponController.getStats);

// ===== USER ROUTES =====

// Validate coupon
router.post("/validate", couponController.validate);

module.exports = router;
