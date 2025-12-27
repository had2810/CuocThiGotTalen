const express = require("express");
const router = express.Router();
const categoriesController = require("../../controllers/catalogs/categoryController");

const { Response } = require("../../utils/responseHandler");

// List categories (optionally ?active=true)
router.get("/", categoriesController.list);

// Get single category
router.get("/:id", categoriesController.get);

// Create category
router.post("/", categoriesController.create);

// Update category
router.put("/:id", categoriesController.update);

// Soft-delete category
router.delete("/:id", categoriesController.remove);

module.exports = router;
