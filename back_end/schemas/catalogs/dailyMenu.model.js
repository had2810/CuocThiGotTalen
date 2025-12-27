const mongoose = require("mongoose");

const dailyMenuSchema = new mongoose.Schema(
  {
    // Ngày áp dụng menu (chỉ lưu ngày, không có giờ)
    date: {
      type: Date,
      required: true,
      index: true,
    },
    
    // Loại bữa ăn
    mealType: {
      type: String,
      enum: ["breakfast", "lunch"],
      required: true,
    },
    
    // Danh sách món ăn trong menu
    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        // Giá đặc biệt cho ngày này (null = dùng giá gốc từ Product)
        specialPrice: {
          type: Number,
          default: null,
        },
        // Có đang available không (VD: hết nguyên liệu đột xuất)
        isAvailable: {
          type: Boolean,
          default: true,
        },
      },
    ],
    
    // Trạng thái menu
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
    },
    
    // Ghi chú cho bếp
    note: {
      type: String,
      default: "",
    },
    
    // Ai tạo menu này
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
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

// Compound index: đảm bảo mỗi ngày chỉ có 1 menu cho mỗi bữa
dailyMenuSchema.index({ date: 1, mealType: 1 }, { unique: true });

// Index cho query hiệu quả
dailyMenuSchema.index({ date: 1, status: 1 });
dailyMenuSchema.index({ isDeleted: 1, status: 1 });

// Method: Kiểm tra món còn available không
dailyMenuSchema.methods.isItemAvailable = function (productId) {
  const item = this.items.find(
    (i) => i.productId.toString() === productId.toString()
  );
  return item && item.isAvailable;
};

const DailyMenu = mongoose.model("DailyMenu", dailyMenuSchema);

module.exports = DailyMenu;
