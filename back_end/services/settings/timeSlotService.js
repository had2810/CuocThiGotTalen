const TimeSlot = require("../../schemas/settings/timeSlot.model");
const Order = require("../../schemas/payments/order.model");
const BusinessHours = require("../../schemas/settings/businessHours.model");

const timeSlotService = {
  /**
   * Initialize default time slots (chỉ chạy 1 lần khi setup)
   */
  initializeDefaults: async () => {
    // Không tự thêm dữ liệu mặc định vào database nữa
    return await timeSlotService.getAll();
  },

  /**
   * Get all time slots
   */
  getAll: async () => {
    return await TimeSlot.find({ isDeleted: false }).sort({ startTime: 1 });
  },

  /**
   * Get active time slots
   */
  getActive: async () => {
    return await TimeSlot.find({ isActive: true, isDeleted: false }).sort({ startTime: 1 });
  },

  /**
   * Get by ID
   */
  getById: async (id) => {
    return await TimeSlot.findOne({ _id: id, isDeleted: false });
  },

  /**
   * Get available time slots for a specific date
   * @param {Date} targetDate - Ngày muốn đặt
   * @param {String} mealType - Optional: 'breakfast' hoặc 'lunch' để lọc theo bữa ăn
   */
  getAvailableForDate: async (targetDate, mealType = null) => {
    // Tìm lịch làm việc cho ngày này
    const weekSchedule = await BusinessHours.findScheduleForDate(targetDate);
    
    console.log('🔍 [TimeSlot Debug] targetDate:', targetDate);
    console.log('🔍 [TimeSlot Debug] weekSchedule:', weekSchedule ? 'Found' : 'Not Found');
    
    if (!weekSchedule) {
      console.log('❌ [TimeSlot] No week schedule found for date:', targetDate);
      return []; // Chưa có lịch làm việc cho tuần này
    }
    
    // Kiểm tra ngày này có làm việc không
    const isWorking = weekSchedule.isWorkingDay(targetDate);
    console.log('🔍 [TimeSlot Debug] isWorking:', isWorking);
    console.log('🔍 [TimeSlot Debug] dayOfWeek:', targetDate.getDay());
    console.log('🔍 [TimeSlot Debug] schedule:', JSON.stringify(weekSchedule.schedule));
    
    if (!isWorking) {
      console.log('❌ [TimeSlot] Canteen is closed on this day:', targetDate);
      return []; // Ngày này căn tin nghỉ
    }
    
    // Build query filter
    const filter = {
      isActive: true,
      isDeleted: false,
    };
    
    // Nếu có mealType thì lọc theo bữa ăn
    if (mealType && ['breakfast', 'lunch'].includes(mealType)) {
      filter.mealType = mealType;
    }
    
    // Get all active slots (with optional mealType filter)
    const allSlots = await TimeSlot.find(filter).sort({ startTime: 1 });
    
    console.log('🔍 [TimeSlot Debug] filter:', JSON.stringify(filter));
    console.log('🔍 [TimeSlot Debug] allSlots count:', allSlots.length);
    
    // Trả về tất cả các slot đang active
    const availableSlots = allSlots.map(slot => ({
      ...slot.toJSON(),
    }));
    
    return availableSlots;
  },

  /**
   * Validate time slot booking
   * @param {String} slotId - Time slot ID
   * @param {Date} pickupDate - Ngày muốn nhận (YYYY-MM-DD)
   */
  validateBooking: async (slotId, pickupDate) => {
    console.log('🔍 [ValidateBooking] Input:', {
      slotId,
      pickupDate,
      pickupDateType: typeof pickupDate
    });
    
    const slot = await TimeSlot.findOne({ _id: slotId, isDeleted: false });
    if (!slot) {
      return {
        valid: false,
        message: "Không tìm thấy ca này"
      };
    }
    if (!slot.isActive) {
      return {
        valid: false,
        message: "Ca này hiện không khả dụng"
      };
    }
    
    // Parse date string theo UTC để tránh timezone issue
    // Nếu pickupDate = "2025-12-15", tạo Date object với UTC midnight
    const targetDate = new Date(pickupDate + 'T00:00:00.000Z');
    const now = new Date();
    
    console.log('🔍 [ValidateBooking] Parsed dates:', {
      targetDate,
      targetDateUTC: targetDate.toISOString(),
      now: now.toISOString(),
      slotOrderWindow: `${slot.orderWindowStart} - ${slot.orderWindowEnd}`
    });
    
    // Tìm lịch làm việc cho ngày này
    const weekSchedule = await BusinessHours.findScheduleForDate(targetDate);
    if (!weekSchedule) {
      return {
        valid: false,
        message: "Chưa có lịch làm việc cho tuần này"
      };
    }
    
    // Kiểm tra ngày này có làm việc không
    const isWorking = weekSchedule.isWorkingDay(targetDate);
    if (!isWorking) {
      return {
        valid: false,
        message: "Căn tin nghỉ vào ngày này"
      };
    }
    // Tạo pickup datetime
    const [hours, minutes] = slot.startTime.split(":");
    const pickupDateTime = new Date(targetDate);
    pickupDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    // === LOGIC ĐẶT HÀNG DỰA VÀO ORDER WINDOW ===
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTimeInMinutes = currentHour * 60 + currentMinute;
    
    // Lấy order window từ slot
    const [orderStartHour, orderStartMin] = (slot.orderWindowStart || "00:00").split(":").map(Number);
    const [orderEndHour, orderEndMin] = (slot.orderWindowEnd || "23:59").split(":").map(Number);
    const orderStartInMinutes = orderStartHour * 60 + orderStartMin;
    const orderEndInMinutes = orderEndHour * 60 + orderEndMin;
    
    // Kiểm tra order window có qua đêm không (VD: 21:00 → 07:00)
    const isOvernightWindow = orderStartInMinutes > orderEndInMinutes;
    
    // Tính ngày bắt đầu và kết thúc của order window
    let orderWindowStartDate, orderWindowEndDate;
    
    if (isOvernightWindow) {
      // Order window qua đêm (VD: 21:00 hôm trước → 07:00 sáng)
      if (currentTimeInMinutes >= orderStartInMinutes) {
        // Hiện tại >= 21:00 → đặt cho ngày mai
        orderWindowStartDate = new Date(now);
        orderWindowStartDate.setHours(orderStartHour, orderStartMin, 0, 0);
        
        orderWindowEndDate = new Date(now);
        orderWindowEndDate.setDate(now.getDate() + 1);
        orderWindowEndDate.setHours(orderEndHour, orderEndMin, 0, 0);
      } else {
        // Hiện tại < 21:00 (VD: 06:00 sáng) → đặt cho hôm nay
        orderWindowStartDate = new Date(now);
        orderWindowStartDate.setDate(now.getDate() - 1);
        orderWindowStartDate.setHours(orderStartHour, orderStartMin, 0, 0);
        
        orderWindowEndDate = new Date(now);
        orderWindowEndDate.setHours(orderEndHour, orderEndMin, 0, 0);
      }
    } else {
      // Order window trong ngày (VD: 08:00 → 18:00)
      orderWindowStartDate = new Date(now);
      orderWindowStartDate.setHours(orderStartHour, orderStartMin, 0, 0);
      
      orderWindowEndDate = new Date(now);
      orderWindowEndDate.setHours(orderEndHour, orderEndMin, 0, 0);
    }
    
    // Kiểm tra hiện tại có trong order window không
    const isInOrderWindow = now >= orderWindowStartDate && now <= orderWindowEndDate;
    
    if (!isInOrderWindow) {
      const orderWindowStr = `${slot.orderWindowStart || "00:00"} - ${slot.orderWindowEnd || "23:59"}`;
      return {
        valid: false,
        message: `Chỉ được đặt hàng trong khung giờ ${orderWindowStr}`
      };
    }
    
    // Xác định ngày pickup hợp lệ dựa vào order window
    let validPickupDate;
    
    if (isOvernightWindow) {
      // Order window qua đêm
      if (currentTimeInMinutes >= orderStartInMinutes) {
        // Hiện tại >= 21:00 → pickup ngày mai
        validPickupDate = new Date(now);
        validPickupDate.setDate(now.getDate() + 1);
      } else {
        // Hiện tại trong khoảng 00:00 - 07:00 → pickup hôm nay
        validPickupDate = new Date(now);
      }
    } else {
      // Order window trong ngày
      if (pickupDateTime > now) {
        // Nếu giờ pickup > giờ hiện tại → pickup hôm nay
        validPickupDate = new Date(now);
      } else {
        // Nếu giờ pickup <= giờ hiện tại → pickup ngày mai
        validPickupDate = new Date(now);
        validPickupDate.setDate(now.getDate() + 1);
      }
    }
    
    // So sánh chỉ date (không quan tâm time)
    const targetDateOnly = new Date(targetDate);
    targetDateOnly.setUTCHours(0, 0, 0, 0);
    
    const validPickupDateOnly = new Date(validPickupDate);
    validPickupDateOnly.setUTCHours(0, 0, 0, 0);
    
    console.log('🔍 [ValidateBooking] Date comparison:', {
      validPickupDate: validPickupDateOnly.toISOString(),
      targetDateOnly: targetDateOnly.toISOString(),
      areEqual: targetDateOnly.getTime() === validPickupDateOnly.getTime()
    });
    
    // TEMPORARY FIX: Bỏ qua validation ngày để cho phép đặt trong ngày
    // TODO: Cấu hình order window phù hợp trong Admin Panel
    console.log('⚠️ [ValidateBooking] Skipping date validation - allowing same-day orders');
    
    /* COMMENTED OUT - Date validation
    // So sánh ngày pickup user chọn với ngày hợp lệ
    if (targetDateOnly.getTime() !== validPickupDateOnly.getTime()) {
      const validDateStr = validPickupDateOnly.toLocaleDateString('vi-VN');
      return {
        valid: false,
        message: `Vui lòng chọn ngày nhận hàng là ${validDateStr}`
      };
    }
    */

    // Kiểm tra capacity nếu có giới hạn
    if (slot.capacity && slot.capacity > 0) {
      const bookedCount = await Order.countDocuments({
        pickupSlot: slotId,
        pickupDate: targetDate,
        orderStatus: { $nin: ['Cancelled'] },
        isDeleted: false
      });
      
      if (bookedCount >= slot.capacity) {
        return {
          valid: false,
          message: `Ca ${slot.name} đã đầy (${bookedCount}/${slot.capacity}). Vui lòng chọn ca khác.`
        };
      }
    }

    return {
      valid: true,
      slot,
      pickupDateTime,
    };
  },

  /**
   * Create new time slot
   */
  create: async (data) => {
    const slot = new TimeSlot(data);
    return await slot.save();
  },

  /**
   * Update time slot
   */
  update: async (id, data) => {
    return await TimeSlot.findOneAndUpdate(
      { _id: id, isDeleted: false },
      data,
      { new: true }
    );
  },

  /**
   * Soft delete
   */
  delete: async (id) => {
    return await TimeSlot.findByIdAndUpdate(id, { isDeleted: true }, { new: true });
  },

  /**
   * Get statistics for a date range
   */
  getStats: async (startDate, endDate) => {
    const stats = await Order.aggregate([
      {
        $match: {
          pickupTime: { $gte: startDate, $lte: endDate },
          orderStatus: { $nin: ['Cancelled'] },
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: "%Y-%m-%d", date: "$pickupTime" } },
            hour: { $hour: "$pickupTime" },
          },
          count: { $sum: 1 },
          totalAmount: { $sum: "$totalAmount" },
        },
      },
      {
        $sort: { "_id.date": 1, "_id.hour": 1 },
      },
    ]);
    
    return stats;
  },
};

module.exports = timeSlotService;
