const express = require("express");
const router = express.Router();
const timeSlotController = require("../../controllers/settings/timeSlotController");
const { authenticate, authorize } = require("../../utils/authHandler");

// Public routes (cho customer app)
router.get("/active", timeSlotController.getActive);
router.get("/available/:date", timeSlotController.getAvailableForDate);
router.post("/validate", timeSlotController.validateBooking);

// Admin routes (tạm thời bỏ authenticate để test)
router.get("/", timeSlotController.getAll);
router.get("/stats", timeSlotController.getStats);
router.get("/:id", timeSlotController.getById);
router.post("/", timeSlotController.create);
router.put("/:id", timeSlotController.update);
router.delete("/:id", timeSlotController.delete);

module.exports = router;
