const express = require("express");
const router = express.Router();
const permissionController = require("../../controllers/accounts/permissionController");

// Get all permissions
router.get("/", permissionController.list);

// Get permission by ID
router.get("/:id", permissionController.get);

// Create new permission
router.post("/", permissionController.create);

// Update permission
router.put("/:id", permissionController.update);

// Delete permission (soft delete)
router.delete("/:id", permissionController.remove);

module.exports = router;
