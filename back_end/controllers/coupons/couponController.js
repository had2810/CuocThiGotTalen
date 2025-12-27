const couponService = require("../../services/coupons/couponService");
const { Response } = require("../../utils/responseHandler");

const couponController = {
  // List coupons (Admin)
  list: async (req, res) => {
    try {
      const { page, limit, isActive, search } = req.query;
      
      const filter = {};
      
      if (isActive !== undefined) {
        filter.isActive = isActive === "true";
      }
      
      if (search) {
        filter.$or = [
          { code: { $regex: search, $options: "i" } },
          { description: { $regex: search, $options: "i" } },
        ];
      }
      
      if (page || limit) {
        const data = await couponService.paginate({
          page: parseInt(page) || 1,
          limit: parseInt(limit) || 20,
          filter,
        });
        return Response(res, 200, true, data);
      }
      
      const items = await couponService.list(filter);
      return Response(res, 200, true, items);
    } catch (error) {
      console.error("Error listing coupons:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Get coupon by ID (Admin)
  get: async (req, res) => {
    try {
      const coupon = await couponService.getById(req.params.id);
      
      if (!coupon) {
        return Response(res, 404, false, { message: "Coupon not found" });
      }
      
      return Response(res, 200, true, coupon);
    } catch (error) {
      console.error("Error getting coupon:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Create coupon (Admin)
  create: async (req, res) => {
    try {
      const {
        code,
        description,
        discountType,
        discountValue,
        minOrderAmount,
        maxDiscountAmount,
        startDate,
        endDate,
        usageLimit,
        usagePerUser,
        applicableCategories,
        applicableProducts,
        isActive,
      } = req.body;
      
      // Validation
      if (!code) {
        return Response(res, 400, false, { message: "Coupon code is required" });
      }
      
      if (!description) {
        return Response(res, 400, false, { message: "Description is required" });
      }
      
      if (!discountType || !["percentage", "fixed"].includes(discountType)) {
        return Response(res, 400, false, { message: "Invalid discount type" });
      }
      
      if (!discountValue || discountValue <= 0) {
        return Response(res, 400, false, { message: "Discount value must be greater than 0" });
      }
      
      if (!startDate || !endDate) {
        return Response(res, 400, false, { message: "Start date and end date are required" });
      }
      
      const coupon = await couponService.create({
        code,
        description,
        discountType,
        discountValue,
        minOrderAmount: minOrderAmount || 0,
        maxDiscountAmount,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        usageLimit,
        usagePerUser: usagePerUser || 1,
        applicableCategories: applicableCategories || [],
        applicableProducts: applicableProducts || [],
        isActive: isActive !== undefined ? isActive : true,
      });
      
      return Response(res, 201, true, {
        message: "Coupon created successfully",
        coupon,
      });
    } catch (error) {
      console.error("Error creating coupon:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Update coupon (Admin)
  update: async (req, res) => {
    try {
      const coupon = await couponService.update(req.params.id, req.body);
      
      return Response(res, 200, true, {
        message: "Coupon updated successfully",
        coupon,
      });
    } catch (error) {
      console.error("Error updating coupon:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Delete coupon (Admin)
  remove: async (req, res) => {
    try {
      await couponService.remove(req.params.id);
      
      return Response(res, 200, true, { message: "Coupon deleted successfully" });
    } catch (error) {
      console.error("Error deleting coupon:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Toggle coupon status (Admin)
  toggleStatus: async (req, res) => {
    try {
      const coupon = await couponService.toggleStatus(req.params.id);
      
      return Response(res, 200, true, {
        message: `Coupon ${coupon.isActive ? "activated" : "deactivated"} successfully`,
        coupon,
      });
    } catch (error) {
      console.error("Error toggling coupon status:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Validate coupon (User)
  validate: async (req, res) => {
    try {
      const { code, userId, cartItems, cartTotal } = req.body;
      
      if (!code) {
        return Response(res, 400, false, { message: "Coupon code is required" });
      }
      
      if (!userId) {
        return Response(res, 400, false, { message: "User ID is required" });
      }
      
      if (!cartTotal || cartTotal <= 0) {
        return Response(res, 400, false, { message: "Cart total is required" });
      }
      
      const result = await couponService.validate({
        code,
        userId,
        cartItems: cartItems || [],
        cartTotal,
      });
      
      if (!result.valid) {
        return Response(res, 400, false, { message: result.message });
      }
      
      return Response(res, 200, true, result);
    } catch (error) {
      console.error("Error validating coupon:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Get coupon statistics (Admin)
  getStats: async (req, res) => {
    try {
      const stats = await couponService.getStats(req.params.id);
      
      return Response(res, 200, true, stats);
    } catch (error) {
      console.error("Error getting coupon stats:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },
};

module.exports = couponController;
