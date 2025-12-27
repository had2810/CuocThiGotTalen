const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    // Thông tin đơn hàng
    orderCode: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        productName: String,
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        price: {
          type: Number,
          required: true,
        },
        subtotal: {
          type: Number,
          required: true,
        },
      },
    ],
    
    // Tổng tiền
    subtotal: {
      type: Number,
      required: false, // Tổng trước giảm giá (nếu có coupon)
    },
    
    // Coupon/Mã giảm giá
    couponCode: {
      type: String,
      uppercase: true,
    },
    
    couponDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Loyalty points discount
    pointsUsed: {
      type: Number,
      default: 0,
      min: 0,
    },

    pointsDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },
    
    totalAmount: {
      type: Number,
      required: true,
    },
    
    // QR Code URL (Cloudinary)
    qrCodeUrl: {
      type: String,
      required: false,
    },
    
    // Thông tin thanh toán
    paymentMethod: {
      type: String,
      enum: ["COD", "MoMo", "Banking"],
      default: "COD",
    },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed", "Refunded"],
      default: "Pending",
    },
    paidAt: {
      type: Date,
    },
    
    // Thông tin MoMo (nếu thanh toán qua MoMo)
    momoTransaction: {
      orderId: String,
      requestId: String,
      transId: String,
      resultCode: Number,
      message: String,
      payType: String,
    },
    
    // Trạng thái đơn hàng
    orderStatus: {
      type: String,
      enum: ["Pending", "Confirmed", "Preparing", "Ready", "Delivered", "Cancelled"],
      default: "Pending",
    },
    
    // Phương thức nhận hàng (cho căn tin)
    pickupMethod: {
      type: String,
      enum: ["delivery", "pickup", "dine-in"],
      default: "pickup", // Mặc định là tự lấy (phù hợp căn tin)
    },
    
    // Số bàn (nếu ăn tại chỗ)
    tableNumber: {
      type: String,
      trim: true,
    },
    
    // Ngày nhận hàng (chỉ ngày, không có giờ)
    pickupDate: {
      type: Date,
      required: true,
    },
    
    // Ca nhận hàng (reference to TimeSlot)
    pickupSlot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TimeSlot",
      required: true,
    },
    
    // Loại bữa ăn (breakfast/lunch) - để nhận biết deadline đặt hàng
    mealType: {
      type: String,
      enum: ["breakfast", "lunch"],
      required: true,
    },
    
    // Thời gian dự kiến lấy đồ (deprecated - sử dụng pickupDate + pickupSlot)
    pickupTime: {
      type: Date,
    },
    
    // Thời gian món ăn sẵn sàng
    readyAt: {
      type: Date,
    },
    
    // Thời gian giao hàng
    deliveredAt: {
      type: Date,
    },
    
    // Ghi chú và log
    note: String,
    statusLog: [
      {
        status: {
          type: String,
          required: true,
        },
        time: {
          type: Date,
          default: Date.now,
        },
        note: String,
      },
    ],
    
    // Thông tin nhận hàng (nếu giao hàng)
    deliveryInfo: {
      phone: String,
      address: String,
      note: String,
    },
    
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

// Index để tìm kiếm nhanh
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ orderCode: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ pickupMethod: 1 });
orderSchema.index({ tableNumber: 1 });
orderSchema.index({ orderStatus: 1, createdAt: 1 }); // For kitchen display sorting

// Virtual cho JSON response
orderSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Order", orderSchema);
