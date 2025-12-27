const Coupon = require("../../schemas/coupons/coupon.model");
const Product = require("../../schemas/catalogs/products.model");

const couponService = {
  // List coupons with pagination
  list: async (filter = {}) => {
    return await Coupon.find({ isDeleted: false, ...filter })
      .populate("applicableCategories", "name")
      .populate("applicableProducts", "name")
      .sort({ createdAt: -1 });
  },

  paginate: async ({ page = 1, limit = 20, filter = {} }) => {
    const skip = (page - 1) * limit;
    const query = { isDeleted: false, ...filter };
    
    const items = await Coupon.find(query)
      .populate("applicableCategories", "name")
      .populate("applicableProducts", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Coupon.countDocuments(query);
    
    return { items, total, page, limit };
  },

  // Get coupon by ID
  getById: async (id) => {
    return await Coupon.findOne({ _id: id, isDeleted: false })
      .populate("applicableCategories", "name")
      .populate("applicableProducts", "name");
  },

  // Get coupon by code
  getByCode: async (code) => {
    return await Coupon.findOne({ 
      code: code.toUpperCase(), 
      isDeleted: false 
    })
      .populate("applicableCategories", "name")
      .populate("applicableProducts", "name");
  },

  // Create new coupon
  create: async (data) => {
    // Check if code already exists
    const existing = await Coupon.findOne({ 
      code: data.code.toUpperCase(),
      isDeleted: false 
    });
    
    if (existing) {
      throw new Error("Coupon code already exists");
    }
    
    const coupon = new Coupon({
      ...data,
      code: data.code.toUpperCase(),
    });
    
    await coupon.save();
    
    return await Coupon.findById(coupon._id)
      .populate("applicableCategories", "name")
      .populate("applicableProducts", "name");
  },

  // Update coupon
  update: async (id, data) => {
    const coupon = await Coupon.findOne({ _id: id, isDeleted: false });
    if (!coupon) {
      throw new Error("Coupon not found");
    }
    
    // If updating code, check uniqueness
    if (data.code && data.code.toUpperCase() !== coupon.code) {
      const existing = await Coupon.findOne({ 
        code: data.code.toUpperCase(),
        isDeleted: false,
        _id: { $ne: id }
      });
      
      if (existing) {
        throw new Error("Coupon code already exists");
      }
      
      data.code = data.code.toUpperCase();
    }
    
    Object.assign(coupon, data);
    await coupon.save();
    
    return await Coupon.findById(coupon._id)
      .populate("applicableCategories", "name")
      .populate("applicableProducts", "name");
  },

  // Soft delete coupon
  remove: async (id) => {
    const coupon = await Coupon.findOne({ _id: id, isDeleted: false });
    if (!coupon) {
      throw new Error("Coupon not found");
    }
    
    coupon.isDeleted = true;
    await coupon.save();
    
    return true;
  },

  // Toggle active status
  toggleStatus: async (id) => {
    const coupon = await Coupon.findOne({ _id: id, isDeleted: false });
    if (!coupon) {
      throw new Error("Coupon not found");
    }
    
    coupon.isActive = !coupon.isActive;
    await coupon.save();
    
    return coupon;
  },

  // Validate coupon for use
  validate: async ({ code, userId, cartItems = [], cartTotal = 0 }) => {
    const coupon = await couponService.getByCode(code);
    
    if (!coupon) {
      return {
        valid: false,
        message: "Mã giảm giá không tồn tại",
      };
    }
    
    // Check if active
    if (!coupon.isActive) {
      return {
        valid: false,
        message: "Mã giảm giá đã bị vô hiệu hóa",
      };
    }
    
    // Check if expired
    const now = new Date();
    if (now < coupon.startDate) {
      return {
        valid: false,
        message: `Mã giảm giá chưa có hiệu lực (bắt đầu từ ${coupon.startDate.toLocaleDateString("vi-VN")})`,
      };
    }
    
    if (now > coupon.endDate) {
      return {
        valid: false,
        message: "Mã giảm giá đã hết hạn",
      };
    }
    
    // Check usage limit
    if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
      return {
        valid: false,
        message: "Mã giảm giá đã hết lượt sử dụng",
      };
    }
    
    // Check user usage limit
    if (!coupon.canUserUse(userId)) {
      return {
        valid: false,
        message: `Bạn đã sử dụng mã này đủ số lần cho phép (${coupon.usagePerUser} lần)`,
      };
    }
    
    // Check minimum order amount
    if (cartTotal < coupon.minOrderAmount) {
      return {
        valid: false,
        message: `Đơn hàng tối thiểu ${coupon.minOrderAmount.toLocaleString("vi-VN")}đ để áp dụng mã này`,
      };
    }
    
    // Check applicable products/categories (if specified)
    if (coupon.applicableProducts.length > 0 || coupon.applicableCategories.length > 0) {
      const isApplicable = await couponService.checkCartApplicability(coupon, cartItems);
      
      if (!isApplicable) {
        return {
          valid: false,
          message: "Mã giảm giá không áp dụng cho sản phẩm trong giỏ hàng",
        };
      }
    }
    
    // Calculate discount
    const discount = couponService.calculateDiscount(coupon, cartTotal);
    
    return {
      valid: true,
      message: "Mã giảm giá hợp lệ",
      coupon: coupon.toJSON(),
      discount,
      finalTotal: Math.max(0, cartTotal - discount),
    };
  },

  // Calculate discount amount
  calculateDiscount: (coupon, subtotal) => {
    let discount = 0;
    
    if (coupon.discountType === "percentage") {
      discount = subtotal * (coupon.discountValue / 100);
      
      // Apply max discount limit
      if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
        discount = coupon.maxDiscountAmount;
      }
    } else {
      // Fixed amount
      discount = coupon.discountValue;
    }
    
    // Discount cannot exceed subtotal
    discount = Math.min(discount, subtotal);
    
    return Math.round(discount);
  },

  // Check if coupon applies to cart items
  checkCartApplicability: async (coupon, cartItems) => {
    if (!cartItems || cartItems.length === 0) return false;
    
    // If no restrictions, apply to all
    if (coupon.applicableProducts.length === 0 && coupon.applicableCategories.length === 0) {
      return true;
    }
    
    // Get product IDs and category IDs from cart
    const productIds = cartItems.map(item => item.productId);
    
    // Check if any product is in applicable list
    if (coupon.applicableProducts.length > 0) {
      const hasApplicableProduct = coupon.applicableProducts.some(
        (productId) => productIds.includes(productId.toString())
      );
      
      if (hasApplicableProduct) return true;
    }
    
    // Check categories
    if (coupon.applicableCategories.length > 0) {
      const products = await Product.find({ _id: { $in: productIds } });
      const categoryIds = products.map(p => p.category?.toString()).filter(Boolean);
      
      const hasApplicableCategory = coupon.applicableCategories.some(
        (catId) => categoryIds.includes(catId.toString())
      );
      
      if (hasApplicableCategory) return true;
    }
    
    return false;
  },

  // Apply coupon (update usage count)
  apply: async (couponId, userId) => {
    const coupon = await Coupon.findById(couponId);
    if (!coupon) {
      throw new Error("Coupon not found");
    }
    
    // Increment total usage count
    coupon.usageCount += 1;
    
    // Update user usage
    const userUsageIndex = coupon.usedBy.findIndex(
      (u) => u.userId.toString() === userId.toString()
    );
    
    if (userUsageIndex >= 0) {
      // User already used this coupon before
      coupon.usedBy[userUsageIndex].usedCount += 1;
      coupon.usedBy[userUsageIndex].lastUsedAt = new Date();
    } else {
      // First time user uses this coupon
      coupon.usedBy.push({
        userId,
        usedCount: 1,
        lastUsedAt: new Date(),
      });
    }
    
    await coupon.save();
    
    console.log(`✅ Coupon ${coupon.code} applied by user ${userId}`);
    console.log(`   Total usage: ${coupon.usageCount}/${coupon.usageLimit || '∞'}`);
    
    return coupon;
  },

  // Get coupon statistics
  getStats: async (couponId) => {
    const coupon = await Coupon.findById(couponId).populate("usedBy.userId", "fullName email");
    if (!coupon) {
      throw new Error("Coupon not found");
    }
    
    const stats = {
      code: coupon.code,
      totalUsage: coupon.usageCount,
      usageLimit: coupon.usageLimit,
      remainingUsage: coupon.remainingUsage,
      uniqueUsers: coupon.usedBy.length,
      usageByUser: coupon.usedBy.map(u => ({
        user: u.userId,
        usedCount: u.usedCount,
        lastUsedAt: u.lastUsedAt,
      })),
      isActive: coupon.isActive,
      isExpired: coupon.isExpired,
    };
    
    return stats;
  },
};

module.exports = couponService;
