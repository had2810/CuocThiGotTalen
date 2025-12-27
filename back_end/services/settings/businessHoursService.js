const BusinessHours = require("../../schemas/settings/businessHours.model");

const businessHoursService = {
  // Initialize default business hours (không tự động insert nữa)
  initializeDefaults: async () => {
    try {
      // Drop old index nếu tồn tại
      try {
        await BusinessHours.collection.dropIndex("dayOfWeek_1");
        console.log("✅ Dropped old dayOfWeek_1 index");
      } catch (err) {
        // Index không tồn tại, bỏ qua
      }

      // Xóa tất cả data cũ (nếu có schema cũ)
      const oldDocs = await BusinessHours.find({ dayOfWeek: { $exists: true } });
      if (oldDocs.length > 0) {
        await BusinessHours.deleteMany({ dayOfWeek: { $exists: true } });
        console.log(`✅ Cleaned up ${oldDocs.length} old business hours documents`);
      }
    } catch (error) {
      console.error("⚠️ Error during BusinessHours migration:", error.message);
    }
    
    return await businessHoursService.getAll();
  },

  // Get all business hours schedules
  getAll: async () => {
    return await BusinessHours.find().sort({ weekStartDate: -1 });
  },

  // Get current week schedule
  getCurrentWeek: async () => {
    const today = new Date();
    return await BusinessHours.findScheduleForDate(today);
  },

  // Get schedule for specific date
  getScheduleForDate: async (date) => {
    return await BusinessHours.findScheduleForDate(date);
  },

  // Create new week schedule
  createWeekSchedule: async (data) => {
    const { weekStartDate, weekEndDate, activeDays = [1, 2, 3, 4, 5, 6], note } = data;
    
    console.log('📅 [BusinessHours Service] Creating schedule with data:', {
      weekStartDate,
      weekEndDate,
      activeDays,
      note
    });
    
    // Tạo schedule cho 7 ngày
    const dayNames = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
    const schedule = [];
    
    for (let i = 1; i <= 7; i++) {
      schedule.push({
        dayOfWeek: i,
        dayName: dayNames[i - 1],
        isActive: activeDays.includes(i),
      });
    }
    
    const businessHours = new BusinessHours({
      weekStartDate: new Date(weekStartDate),
      weekEndDate: new Date(weekEndDate),
      schedule,
      note,
    });
    
    console.log('💾 [BusinessHours Service] Saving to database...');
    await businessHours.save();
    console.log(`✅ [BusinessHours Service] Created successfully!`);
    console.log(`   Week: ${weekStartDate} → ${weekEndDate}`);
    console.log(`   Active days: ${activeDays.join(', ')}`);
    console.log(`   Schedule ID: ${businessHours._id}`);
    
    return businessHours;
  },

  // Update week schedule
  update: async (id, data) => {
    const schedule = await BusinessHours.findByIdAndUpdate(
      id,
      data,
      { new: true }
    );
    return schedule;
  },

  // Delete week schedule
  delete: async (id) => {
    return await BusinessHours.findByIdAndDelete(id);
  },

  // Set current week
  setCurrentWeek: async (id) => {
    // Unset all current weeks
    await BusinessHours.updateMany({}, { isCurrentWeek: false });
    
    // Set this week as current
    return await BusinessHours.findByIdAndUpdate(
      id,
      { isCurrentWeek: true },
      { new: true }
    );
  },

  // Check if a specific date is a working day
  isWorkingDay: async (date) => {
    const schedule = await BusinessHours.findScheduleForDate(date);
    
    if (!schedule) {
      console.log("⚠️ No schedule found for date:", date);
      return false;
    }
    
    return schedule.isWorkingDay(date);
  },
};

module.exports = businessHoursService;
