const businessHoursService = require("../../services/settings/businessHoursService");
const { Response } = require("../../utils/responseHandler");

const businessHoursController = {
  // Get all week schedules
  list: async (req, res) => {
    try {
      const schedules = await businessHoursService.getAll();
      return Response(res, 200, true, schedules);
    } catch (error) {
      console.error("Error getting schedules:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Get current week schedule
  getCurrentWeek: async (req, res) => {
    try {
      const schedule = await businessHoursService.getCurrentWeek();
      
      if (!schedule) {
        return Response(res, 404, false, { message: "Chưa có lịch làm việc cho tuần này" });
      }
      
      return Response(res, 200, true, schedule);
    } catch (error) {
      console.error("Error getting current week:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Create new week schedule
  createWeekSchedule: async (req, res) => {
    try {
      const { weekStartDate, weekEndDate, activeDays, note } = req.body;
      
      console.log('📅 [BusinessHours] Received create request:', {
        weekStartDate,
        weekEndDate,
        activeDays,
        note
      });
      
      if (!weekStartDate || !weekEndDate) {
        console.log('❌ [BusinessHours] Missing required fields');
        return Response(res, 400, false, { message: "weekStartDate và weekEndDate là bắt buộc" });
      }
      
      const schedule = await businessHoursService.createWeekSchedule({
        weekStartDate,
        weekEndDate,
        activeDays,
        note,
      });
      
      return Response(res, 200, true, {
        message: "Đã tạo lịch làm việc tuần",
        schedule,
      });
    } catch (error) {
      console.error("Error creating week schedule:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Update week schedule
  update: async (req, res) => {
    try {
      const { id } = req.params;
      const data = req.body;
      
      const schedule = await businessHoursService.update(id, data);
      
      return Response(res, 200, true, {
        message: "Đã cập nhật lịch",
        schedule,
      });
    } catch (error) {
      console.error("Error updating schedule:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Delete week schedule
  delete: async (req, res) => {
    try {
      const { id } = req.params;
      await businessHoursService.delete(id);
      
      return Response(res, 200, true, { message: "Đã xóa lịch" });
    } catch (error) {
      console.error("Error deleting schedule:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Set current week
  setCurrentWeek: async (req, res) => {
    try {
      const { id } = req.params;
      const schedule = await businessHoursService.setCurrentWeek(id);
      
      return Response(res, 200, true, {
        message: "Đã đặt làm lịch hiện tại",
        schedule,
      });
    } catch (error) {
      console.error("Error setting current week:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Check if date is working day
  checkWorkingDay: async (req, res) => {
    try {
      const { date } = req.query;
      const checkDate = date ? new Date(date) : new Date();
      
      const isWorking = await businessHoursService.isWorkingDay(checkDate);
      
      return Response(res, 200, true, {
        date: checkDate,
        isWorkingDay: isWorking,
      });
    } catch (error) {
      console.error("Error checking working day:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },
};

module.exports = businessHoursController;
