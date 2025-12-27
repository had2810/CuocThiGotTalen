const express = require("express");
const router = express.Router();
const productsController = require("../../controllers/catalogs/productController");
const { Response } = require("../../utils/responseHandler");

// List products with simple pagination and optional search
router.get("/", productsController.list);

// Get single product
router.get("/:id", productsController.get);

// Create product
router.post("/", productsController.create);

// Update product
router.put("/:id", productsController.update);

// Soft-delete product
router.delete("/:id", productsController.remove);

module.exports = router;
