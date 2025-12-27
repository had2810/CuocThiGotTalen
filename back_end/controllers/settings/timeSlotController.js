const timeSlotService = require("../../services/settings/timeSlotService");
const { handleSuccess, handleError } = require("../../utils/responseHandler");

const timeSlotController = {
  /**
   * GET /time-slots - Get all time slots
   */
  getAll: async (req, res) => {
    try {
      const slots = await timeSlotService.getAll();
      handleSuccess(res, slots);
    } catch (error) {
      handleError(res, error);
    }
  },

  /**
   * GET /time-slots/active - Get active time slots
   */
  getActive: async (req, res) => {
    try {
      const slots = await timeSlotService.getActive();
      handleSuccess(res, slots);
    } catch (error) {
      handleError(res, error);
    }
  },

  /**
   * GET /time-slots/:id - Get time slot by ID
   */
  getById: async (req, res) => {
    try {
      const slot = await timeSlotService.getById(req.params.id);
      if (!slot) {
        return handleError(res, { message: "Time slot not found" }, 404);
      }
      handleSuccess(res, slot);
    } catch (error) {
      handleError(res, error);
    }
  },

  /**
   * GET /time-slots/available/:date - Get available slots for specific date
   * Query: ?date=2025-12-04&mealType=breakfast
   */
  getAvailableForDate: async (req, res) => {
    try {
      const { date } = req.params;
      const { mealType } = req.query; // Lấy mealType từ query string
      
      if (!date) {
        return handleError(res, { message: "Date parameter is required" }, 400);
      }
      
      // Validate mealType nếu có
      if (mealType && !['breakfast', 'lunch'].includes(mealType)) {
        return handleError(res, { message: "Invalid mealType. Must be 'breakfast' or 'lunch'" }, 400);
      }
      
      const targetDate = new Date(date);
      
      if (isNaN(targetDate.getTime())) {
        return handleError(res, { message: "Invalid date format" }, 400);
      }
      
      const slots = await timeSlotService.getAvailableForDate(targetDate, mealType);
      handleSuccess(res, slots);
    } catch (error) {
      handleError(res, error);
    }
  },

  /**
   * POST /time-slots/validate - Validate booking
   * Body: { slotId, pickupDate }
   */
  validateBooking: async (req, res) => {
    try {
      const { slotId, pickupDate } = req.body;
      
      if (!slotId || !pickupDate) {
        return handleError(res, { message: "slotId and pickupDate are required" }, 400);
      }
      
      const validation = await timeSlotService.validateBooking(slotId, pickupDate);
      handleSuccess(res, validation);
    } catch (error) {
      handleError(res, error);
    }
  },

  /**
   * POST /time-slots - Create new time slot (Admin only)
   */
  create: async (req, res) => {
    try {
      const slot = await timeSlotService.create(req.body);
      handleSuccess(res, slot, 201);
    } catch (error) {
      handleError(res, error);
    }
  },

  /**
   * PUT /time-slots/:id - Update time slot (Admin only)
   */
  update: async (req, res) => {
    try {
      const slot = await timeSlotService.update(req.params.id, req.body);
      if (!slot) {
        return handleError(res, { message: "Time slot not found" }, 404);
      }
      handleSuccess(res, slot);
    } catch (error) {
      handleError(res, error);
    }
  },

  /**
   * DELETE /time-slots/:id - Soft delete time slot (Admin only)
   */
  delete: async (req, res) => {
    try {
      const slot = await timeSlotService.delete(req.params.id);
      if (!slot) {
        return handleError(res, { message: "Time slot not found" }, 404);
      }
      handleSuccess(res, { message: "Time slot deleted successfully" });
    } catch (error) {
      handleError(res, error);
    }
  },

  /**
   * GET /time-slots/stats - Get statistics
   * Query: ?startDate=2025-12-01&endDate=2025-12-31
   */
  getStats: async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return handleError(res, { message: "startDate and endDate are required" }, 400);
      }
      
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return handleError(res, { message: "Invalid date format" }, 400);
      }
      
      const stats = await timeSlotService.getStats(start, end);
      handleSuccess(res, stats);
    } catch (error) {
      handleError(res, error);
    }
  },
};

module.exports = timeSlotController;
