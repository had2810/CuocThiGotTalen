const mongoose = require("mongoose");

/**
 * Time Slot Schema - Quản lý khung giờ đặt trước cho căn tin
 * VD: 11:30-11:45, 11:45-12:00, 12:00-12:15
 */
const timeSlotSchema = new mongoose.Schema(
  {
    // Tên khung giờ (VD: "Sáng", "Trưa", "Chiều")
    name: {
      type: String,
      required: true,
      trim: true,
    },
    
    // Loại bữa ăn (đồng bộ với DailyMenu)
    mealType: {
      type: String,
      enum: ["breakfast", "lunch"],
      required: true,
      index: true,
    },
    
    // Giờ bắt đầu (format: "HH:mm")
    startTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/,
    },
    
    // Giờ kết thúc (format: "HH:mm")
    endTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/,
    },
    
    // Khung giờ cho phép đặt trước (VD: Sáng đặt từ 18:00-23:59 hôm trước)
    orderWindowStart: {
      type: String,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/,
      default: "00:00", // Mặc định cho phép đặt từ 0:00
    },
    
    orderWindowEnd: {
      type: String,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/,
      default: "23:59", // Mặc định cho phép đặt đến 23:59
    },
    
    // Giới hạn số lượng đơn hàng cho slot này (optional)
    capacity: {
      type: Number,
      min: 0,
      default: 0, // 0 = không giới hạn
    },
    
    // Trạng thái hoạt động
    isActive: {
      type: Boolean,
      default: true,
    },
    
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Index để query nhanh
timeSlotSchema.index({ isActive: 1, isDeleted: 1 });
timeSlotSchema.index({ startTime: 1, endTime: 1 });
timeSlotSchema.index({ mealType: 1, isActive: 1 }); // Index cho filter theo mealType

// Virtual: Display label
timeSlotSchema.virtual("label").get(function () {
  return `${this.name} (${this.startTime} - ${this.endTime})`;
});



timeSlotSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("TimeSlot", timeSlotSchema);
