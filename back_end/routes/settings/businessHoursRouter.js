const express = require("express");
const router = express.Router();
const businessHoursController = require("../../controllers/settings/businessHoursController");

// Get all week schedules
router.get("/", businessHoursController.list);

// Get current week schedule
router.get("/current-week", businessHoursController.getCurrentWeek);

// Check if date is working day
router.get("/check-working-day", businessHoursController.checkWorkingDay);

// Create new week schedule
router.post("/", businessHoursController.createWeekSchedule);

// Set current week
router.put("/:id/set-current", businessHoursController.setCurrentWeek);

// Update week schedule
router.put("/:id", businessHoursController.update);

// Delete week schedule
router.delete("/:id", businessHoursController.delete);

module.exports = router;
