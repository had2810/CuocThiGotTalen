const express = require("express");
const router = express.Router();
const reviewController = require("../../controllers/catalogs/reviewController");
const { authenticate } = require("../../utils/authHandler");

// Kiểm tra có thể review không
router.get("/can-review", reviewController.canReview);

// Tạo review (yêu cầu login)
router.post("/", reviewController.create);

// Lấy reviews của 1 product (public)
router.get("/product/:productId", reviewController.getByProduct);

// Lấy rating trung bình của product (public)
router.get("/product/:productId/rating", reviewController.getAverageRating);

// Lấy danh sách order có thể review cho product
router.get("/product/:productId/reviewable-orders", reviewController.getReviewableOrders);

// Xóa review (yêu cầu login)
router.delete("/:reviewId", reviewController.delete);

module.exports = router;
