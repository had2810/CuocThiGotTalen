const mongoose = require("mongoose");

const businessHoursSchema = new mongoose.Schema(
  {
    // Tuần bắt đầu (Thứ 2)
    weekStartDate: {
      type: Date,
      required: true,
    },
    
    // Tuần kết thúc (Chủ nhật)
    weekEndDate: {
      type: Date,
      required: true,
    },
    
    // Lịch làm việc trong tuần (7 ngày)
    schedule: [
      {
        dayOfWeek: {
          type: Number,
          required: true,
          min: 1, // 1 = Thứ 2
          max: 7, // 7 = Chủ nhật
        },
        dayName: {
          type: String,
          required: true,
          enum: ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"],
        },
        isActive: {
          type: Boolean,
          default: true, // true = làm việc, false = nghỉ
        },
      }
    ],
    
    // Trạng thái lịch này (để biết lịch nào đang được áp dụng)
    isCurrentWeek: {
      type: Boolean,
      default: false,
    },
    
    // Ghi chú
    note: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Index
businessHoursSchema.index({ weekStartDate: 1, weekEndDate: 1 });
businessHoursSchema.index({ isCurrentWeek: 1 });

// Method: Kiểm tra ngày cụ thể có làm việc không
businessHoursSchema.methods.isWorkingDay = function(date) {
  const dayOfWeek = date.getDay();
  const convertedDay = dayOfWeek === 0 ? 7 : dayOfWeek; // 0 (CN) -> 7
  
  const daySchedule = this.schedule.find(s => s.dayOfWeek === convertedDay);
  return daySchedule ? daySchedule.isActive : false;
};

// Method: Kiểm tra date có nằm trong tuần này không
businessHoursSchema.methods.isInWeek = function(date) {
  const checkDate = new Date(date);
  checkDate.setHours(0, 0, 0, 0);
  
  const startDate = new Date(this.weekStartDate);
  startDate.setHours(0, 0, 0, 0);
  
  const endDate = new Date(this.weekEndDate);
  endDate.setHours(23, 59, 59, 999);
  
  return checkDate >= startDate && checkDate <= endDate;
};

// Static method: Tìm lịch cho ngày cụ thể
businessHoursSchema.statics.findScheduleForDate = async function(date) {
  // Parse input date và reset về đầu ngày (UTC)
  const checkDate = new Date(date);
  checkDate.setUTCHours(0, 0, 0, 0);
  
  console.log('🔍 [BusinessHours] Finding schedule for date:', checkDate);
  console.log('🔍 [BusinessHours] Date string:', date);
  
  const allSchedules = await this.find({});
  console.log('🔍 [BusinessHours] Total schedules in DB:', allSchedules.length);
  
  if (allSchedules.length > 0) {
    const firstStart = new Date(allSchedules[0].weekStartDate);
    const firstEnd = new Date(allSchedules[0].weekEndDate);
    console.log('🔍 [BusinessHours] First schedule:', {
      weekStartDate: firstStart,
      weekEndDate: firstEnd
    });
  }
  
  // Lấy tất cả schedules và tìm theo logic ngày
  for (const schedule of allSchedules) {
    const startDate = new Date(schedule.weekStartDate);
    const endDate = new Date(schedule.weekEndDate);
    
    // Reset về đầu ngày để so sánh
    startDate.setUTCHours(0, 0, 0, 0);
    endDate.setUTCHours(23, 59, 59, 999);
    
    if (checkDate >= startDate && checkDate <= endDate) {
      console.log('✅ [BusinessHours] Found matching schedule!');
      return schedule;
    }
  }
  
  console.log('❌ [BusinessHours] No matching schedule found');
  return null;
};

// JSON transformation
businessHoursSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

const BusinessHours = mongoose.model("BusinessHours", businessHoursSchema);

module.exports = BusinessHours;
