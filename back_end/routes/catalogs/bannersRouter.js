const express = require("express");
const router = express.Router();
const bannerController = require("../../controllers/catalogs/bannerController");
const bannerUploadController = require("../../controllers/catalogs/bannerUploadController");
const multer = require('multer');
const upload = multer();

// List banners
router.get("/", bannerController.list);

// Get single banner
router.get("/:id", bannerController.get);
// Upload image for banner
router.post("/upload-image", upload.single('file'), bannerUploadController.upload);

// Create banner
router.post("/", bannerController.create);

// Update banner
router.put("/:id", bannerController.update);

// Soft-delete banner
router.delete("/:id", bannerController.remove);

module.exports = router;
