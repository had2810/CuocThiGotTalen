const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema(
  {
    // Mã giảm giá
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    
    // Mô tả
    description: {
      type: String,
      required: true,
    },
    
    // Loại giảm giá
    discountType: {
      type: String,
      enum: ["percentage", "fixed"],
      required: true,
    },
    
    // Giá trị giảm (% hoặc VNĐ)
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    
    // Đơn hàng tối thiểu để áp dụng
    minOrderAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    
    // Giảm giá tối đa (chỉ với percentage)
    maxDiscountAmount: {
      type: Number,
      min: 0,
    },
    
    // Thời gian hiệu lực
    startDate: {
      type: Date,
      required: true,
    },
    
    endDate: {
      type: Date,
      required: true,
    },
    
    // Giới hạn sử dụng
    usageLimit: {
      type: Number,
      default: null, // null = unlimited
      min: 0,
    },
    
    usageCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    
    usagePerUser: {
      type: Number,
      default: 1, // Mỗi user dùng tối đa 1 lần
      min: 1,
    },
    
    // Điều kiện áp dụng (optional)
    applicableCategories: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
    }],
    
    applicableProducts: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
    }],
    
    // Trạng thái
    isActive: {
      type: Boolean,
      default: true,
    },
    
    // Lưu trữ lịch sử sử dụng
    usedBy: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        usedCount: {
          type: Number,
          default: 1,
        },
        lastUsedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    
    // Soft delete
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
couponSchema.index({ code: 1, isDeleted: 1 });
couponSchema.index({ isActive: 1, startDate: 1, endDate: 1 });
couponSchema.index({ "usedBy.userId": 1 });

// Virtual: Check if coupon is expired
couponSchema.virtual("isExpired").get(function () {
  return new Date() > this.endDate;
});

// Virtual: Check if coupon is not started yet
couponSchema.virtual("isNotStarted").get(function () {
  return new Date() < this.startDate;
});

// Virtual: Check if usage limit reached
couponSchema.virtual("isUsageLimitReached").get(function () {
  if (this.usageLimit === null) return false;
  return this.usageCount >= this.usageLimit;
});

// Virtual: Remaining usage
couponSchema.virtual("remainingUsage").get(function () {
  if (this.usageLimit === null) return Infinity;
  return Math.max(0, this.usageLimit - this.usageCount);
});

// Method: Check if user can use this coupon
couponSchema.methods.canUserUse = function (userId) {
  const userUsage = this.usedBy.find(
    (u) => u.userId.toString() === userId.toString()
  );
  
  if (!userUsage) return true; // User chưa dùng bao giờ
  
  return userUsage.usedCount < this.usagePerUser;
};

// Method: Get user usage count
couponSchema.methods.getUserUsageCount = function (userId) {
  const userUsage = this.usedBy.find(
    (u) => u.userId.toString() === userId.toString()
  );
  return userUsage ? userUsage.usedCount : 0;
};

// Validation: endDate phải sau startDate
couponSchema.pre("save", function (next) {
  if (this.endDate <= this.startDate) {
    return next(new Error("End date must be after start date"));
  }
  
  // Validate discountValue
  if (this.discountType === "percentage" && this.discountValue > 100) {
    return next(new Error("Percentage discount cannot exceed 100%"));
  }
  
  next();
});

// JSON transformation
couponSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

const Coupon = mongoose.model("Coupon", couponSchema);

module.exports = Coupon;
