const express = require("express");
const router = express.Router();
const userController = require("../../controllers/accounts/userController");

// Get all users
router.get("/", userController.list);

// Get user by ID
router.get("/:id", userController.get);

// Create new user
router.post("/", userController.create);

// Update user
router.put("/:id", userController.update);

// Delete user (soft delete)
router.delete("/:id", userController.remove);

// Change user status
router.patch("/:id/status", userController.changeStatus);

// Get loyalty points
router.get("/:id/loyalty-points", userController.getLoyaltyPoints);

module.exports = router;
