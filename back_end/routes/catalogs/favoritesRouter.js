const express = require("express");
const router = express.Router();
const favoriteController = require("../../controllers/catalogs/favoriteController");

// Lấy danh sách favorites (với userId từ query)
router.get("/", favoriteController.list);

// Kiểm tra xem product có được favorite không (với userId từ query)
router.get("/check/:productId", favoriteController.check);

// Đếm số lượng favorites (với userId từ query)
router.get("/count", favoriteController.count);

// Toggle favorite (với userId từ body)
router.post("/toggle", favoriteController.toggle);

// Thêm vào favorite (với userId từ body)
router.post("/", favoriteController.create);

// Xóa khỏi favorite (với userId từ query)
router.delete("/:productId", favoriteController.remove);

module.exports = router;

