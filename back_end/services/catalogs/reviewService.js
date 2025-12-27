const Review = require("../../schemas/catalogs/review.model");
const Product = require("../../schemas/catalogs/products.model");
const Order = require("../../schemas/payments/order.model");
const mongoose = require("mongoose");

const reviewService = {
  // Tạo review mới
  create: async ({ productId, userId, orderId, rating, comment, images }) => {
    console.log('📝 Creating review:', { productId, userId, orderId, rating, images });
    
    // Kiểm tra product tồn tại
    const product = await Product.findById(productId);
    if (!product || product.isDeleted) throw new Error("Product not found");

    // Nếu có orderId, kiểm tra order
    if (orderId) {
      const order = await Order.findById(orderId);
      if (!order || order.isDeleted) throw new Error("Order not found");
      
      console.log('   Order userId:', order.userId.toString());
      console.log('   Provided userId:', userId.toString());
      
      if (order.userId.toString() !== userId.toString()) throw new Error("Order does not belong to you");
      
      // Kiểm tra order đã hoàn thành chưa (Delivered)
      if (order.orderStatus !== "Delivered") throw new Error("Can only review delivered orders");
      
      // Kiểm tra product có trong order không
      const hasProduct = order.items.some(item => item.productId.toString() === productId.toString());
      console.log('   Product in order?', hasProduct);
      
      if (!hasProduct) throw new Error("Product not found in this order");

      // Kiểm tra order này đã review product này chưa
      const existing = await Review.findOne({ 
        product: productId, 
        user: userId, 
        order: orderId,
        isDeleted: { $ne: true } 
      });
      if (existing) throw new Error("You already reviewed this product for this order");
    } else {
      // Nếu không có orderId, chỉ kiểm tra user đã review product chưa
      const existing = await Review.findOne({ 
        product: productId, 
        user: userId,
        order: { $exists: false },
        isDeleted: { $ne: true } 
      });
      if (existing) throw new Error("You already reviewed this product");
    }

    const review = new Review({ 
      product: productId, 
      user: userId, 
      order: orderId || undefined, 
      rating, 
      comment, 
      images: images || [] 
    });
    await review.save();
    
    console.log('✅ Review created:', review._id);
    return review;
  },

  // Lấy reviews của 1 product
  getByProduct: async (productId, { page = 1, limit = 20 } = {}) => {
    const skip = (page - 1) * limit;
    const filter = { product: productId, isDeleted: { $ne: true } };
    const [items, total] = await Promise.all([
      Review.find(filter)
        .populate("user", "userName fullName avatar_url")
        .populate("order", "orderCode")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Review.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  },

  // Tính rating trung bình của product
  getAverageRating: async (productId) => {
    // Convert productId to ObjectId nếu là string
    const objectId = typeof productId === 'string' 
      ? new mongoose.Types.ObjectId(productId) 
      : productId;
      
    const result = await Review.aggregate([
      { $match: { product: objectId, isDeleted: { $ne: true } } },
      { $group: { _id: "$product", avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    
    // if (process.env.DEBUG === 'true') {
    //   console.log('📊 Rating calculation for product:', productId);
    //   console.log('   Result:', result);
    // }
    
    if (!result.length) return { avgRating: 0, count: 0 };
    return { avgRating: Math.round(result[0].avgRating * 10) / 10, count: result[0].count };
  },
  
  // Kiểm tra user đã review product trong order chưa
  canReview: async (userId, productId, orderId) => {
    const order = await Order.findById(orderId);
    if (!order || order.isDeleted) return { canReview: false, reason: "Order not found" };
    if (order.userId.toString() !== userId.toString()) return { canReview: false, reason: "Order does not belong to you" };
    if (order.orderStatus !== "Delivered") return { canReview: false, reason: "Order not delivered yet" };
    
    const hasProduct = order.items.some(item => item.product.toString() === productId.toString());
    if (!hasProduct) return { canReview: false, reason: "Product not in order" };
    
    const existing = await Review.findOne({ 
      product: productId, 
      user: userId, 
      order: orderId,
      isDeleted: { $ne: true } 
    });
    if (existing) return { canReview: false, reason: "Already reviewed" };
    
    return { canReview: true };
  },

  // Lấy order có thể review cho product
  getReviewableOrders: async (userId, productId) => {
    const mongoose = require('mongoose');
    
    console.log('🔍 Finding reviewable orders:');
    console.log('   userId:', userId);
    console.log('   productId:', productId);
    
    // Convert userId to ObjectId
    const userObjectId = mongoose.Types.ObjectId.isValid(userId) 
      ? new mongoose.Types.ObjectId(userId) 
      : userId;
    
    // Tìm orders đã delivered có product này (dùng productId string)
    const orders = await Order.find({
      userId: userObjectId,
      orderStatus: "Delivered",
      isDeleted: { $ne: true },
      "items.productId": productId,  // ✅ FIX: Dùng productId thay vì product
    }).select("_id orderCode deliveredAt items");

    console.log(`📦 Found ${orders.length} delivered orders with this product`);
    
    if (!orders.length) return [];

    // Lọc các order chưa review
    const reviewableOrders = [];
    for (const order of orders) {
      const existing = await Review.findOne({
        product: productId,
        user: userId,
        order: order._id,
        isDeleted: { $ne: true },
      });
      
      console.log(`   Order ${order.orderCode}: ${existing ? 'Already reviewed ✓' : 'Can review ✓'}`);
      
      if (!existing) {
        reviewableOrders.push({
          _id: order._id,
          orderCode: order.orderCode,
          deliveredAt: order.deliveredAt,
        });
      }
    }

    console.log(`✅ Returning ${reviewableOrders.length} reviewable orders`);
    return reviewableOrders;
  },

  // Xóa review (soft delete)
  delete: async (reviewId, userId) => {
    const review = await Review.findById(reviewId);
    if (!review || review.isDeleted) throw new Error("Review not found");
    // Chỉ user tạo review hoặc admin mới xóa được
    if (review.user.toString() !== userId.toString()) throw new Error("Unauthorized");
    review.isDeleted = true;
    await review.save();
    return true;
  },
};

module.exports = reviewService;
