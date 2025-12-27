const express = require("express");
const router = express.Router();
const menuController = require("../../controllers/catalogs/menuController");
const { authenticate } = require("../../utils/authHandler");

// Route public cho khách hàng (không cần auth) - ĐẶT TRƯỚC để tránh conflict với /:id
router.get("/public/available", menuController.getAvailableMenu);

// Routes cho admin (cần authentication)
router.post("/", authenticate, menuController.create);
router.get("/range", authenticate, menuController.getByDateRange);
router.get("/by-date", authenticate, menuController.getByDateAndMeal);
router.post("/copy", authenticate, menuController.copyFrom);
router.get("/:id", authenticate, menuController.getById);
router.put("/:id", authenticate, menuController.update);
router.post("/:id/publish", authenticate, menuController.publish);
router.post("/:id/archive", authenticate, menuController.archive);
router.delete("/:id", authenticate, menuController.delete);

module.exports = router;
