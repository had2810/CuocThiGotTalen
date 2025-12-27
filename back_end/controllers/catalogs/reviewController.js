const reviewService = require("../../services/catalogs/reviewService");
const { Response } = require("../../utils/responseHandler");

const reviewController = {
  // Tạo review (yêu cầu user đã login)
  create: async (req, res) => {
    try {
      console.log('📝 Review create request:');
      console.log('   Body:', req.body);
      console.log('   User from auth:', req.user);
      
      const { productId, orderId, rating, comment, images } = req.body;
      if (!productId || !rating) {
        console.log('❌ Missing required fields');
        return Response(res, 400, false, { message: "productId and rating are required" });
      }
      if (rating < 1 || rating > 5) {
        console.log('❌ Invalid rating value');
        return Response(res, 400, false, { message: "Rating must be between 1 and 5" });
      }
      
      // Validate images array if provided
      if (images && (!Array.isArray(images) || images.length > 5)) {
        console.log('❌ Invalid images format');
        return Response(res, 400, false, { message: "images must be an array with max 5 URLs" });
      }
      
      // userId lấy từ req.user (sau khi authenticate middleware) hoặc từ body để test
      const userId = req.user?.id || req.body.userId;
      console.log('   Using userId:', userId);
      
      if (!userId) {
        console.log('❌ No userId');
        return Response(res, 401, false, { message: "Unauthorized" });
      }

      const review = await reviewService.create({ productId, userId, orderId, rating, comment, images });
      console.log('✅ Review created successfully:', review._id);
      return Response(res, 201, true, review);
    } catch (error) {
      console.error('❌ Review creation error:', error.message);
      console.error('   Stack:', error.stack);
      return Response(res, 500, false, { message: error.message });
    }
  },
  
  // Kiểm tra có thể review không
  canReview: async (req, res) => {
    try {
      const { productId, orderId } = req.query;
      const userId = req.user?.id || req.query.userId;
      
      if (!productId || !orderId || !userId) {
        return Response(res, 400, false, { message: "productId, orderId and userId are required" });
      }
      
      const result = await reviewService.canReview(userId, productId, orderId);
      return Response(res, 200, true, result);
    } catch (error) {
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Lấy reviews của 1 product
  getByProduct: async (req, res) => {
    try {
      const { productId } = req.params;
      const page = parseInt(req.query.page) || 1;
      const limit = Math.min(parseInt(req.query.limit) || 20, 100);
      const data = await reviewService.getByProduct(productId, { page, limit });
      return Response(res, 200, true, data);
    } catch (error) {
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Lấy rating trung bình của product
  getAverageRating: async (req, res) => {
    try {
      const { productId } = req.params;
      const data = await reviewService.getAverageRating(productId);
      return Response(res, 200, true, data);
    } catch (error) {
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Lấy danh sách order có thể review cho product
  getReviewableOrders: async (req, res) => {
    try {
      const { productId } = req.params;
      const userId = req.user?.id || req.query.userId;
      
      if (!userId) {
        return Response(res, 401, false, { message: "Unauthorized" });
      }
      
      const orders = await reviewService.getReviewableOrders(userId, productId);
      return Response(res, 200, true, orders);
    } catch (error) {
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Xóa review
  delete: async (req, res) => {
    try {
      const { reviewId } = req.params;
      const userId = req.user?.id;
      if (!userId) return Response(res, 401, false, { message: "Unauthorized" });
      
      await reviewService.delete(reviewId, userId);
      return Response(res, 200, true, { message: "Review deleted" });
    } catch (error) {
      return Response(res, 500, false, { message: error.message });
    }
  },
};

module.exports = reviewController;
