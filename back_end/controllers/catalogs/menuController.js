const menuService = require("../../services/catalogs/menuService");
const { Response } = require("../../utils/responseHandler");

const menuController = {
  // Tạo menu mới
  create: async (req, res) => {
    try {
      const { date, mealType, items, note } = req.body;
      const createdBy = req.user?.id; // Lấy từ auth middleware

      if (!date || !mealType || !items || items.length === 0) {
        return Response(res, 400, false, {
          message: "date, mealType và items là bắt buộc",
        });
      }

      if (!["breakfast", "lunch"].includes(mealType)) {
        return Response(res, 400, false, {
          message: "mealType phải là 'breakfast' hoặc 'lunch'",
        });
      }

      const menu = await menuService.create({
        date,
        mealType,
        items,
        note,
        createdBy,
      });

      return Response(res, 201, true, menu);
    } catch (error) {
      console.error("Error creating menu:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Lấy menu theo ngày và bữa
  getByDateAndMeal: async (req, res) => {
    try {
      const { date, mealType } = req.query;

      if (!date || !mealType) {
        return Response(res, 400, false, {
          message: "date và mealType là bắt buộc",
        });
      }

      const menu = await menuService.getByDateAndMeal(date, mealType);

      if (!menu) {
        return Response(res, 404, false, {
          message: "Không tìm thấy menu",
        });
      }

      return Response(res, 200, true, menu);
    } catch (error) {
      console.error("Error getting menu:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Lấy menu theo khoảng ngày (dùng cho calendar view)
  getByDateRange: async (req, res) => {
    try {
      const { startDate, endDate, mealType } = req.query;

      if (!startDate || !endDate) {
        return Response(res, 400, false, {
          message: "startDate và endDate là bắt buộc",
        });
      }

      const menus = await menuService.getByDateRange(startDate, endDate, mealType);

      return Response(res, 200, true, menus);
    } catch (error) {
      console.error("Error getting menus by date range:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Lấy menu theo ID
  getById: async (req, res) => {
    try {
      const { id } = req.params;

      const menu = await menuService.getById(id);

      return Response(res, 200, true, menu);
    } catch (error) {
      console.error("Error getting menu:", error);
      return Response(res, 404, false, { message: error.message });
    }
  },

  // Cập nhật menu
  update: async (req, res) => {
    try {
      const { id } = req.params;
      const { items, note, status } = req.body;

      const menu = await menuService.update(id, {
        items,
        note,
        status,
      });

      return Response(res, 200, true, menu);
    } catch (error) {
      console.error("Error updating menu:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Publish menu
  publish: async (req, res) => {
    try {
      const { id } = req.params;

      const menu = await menuService.publish(id);

      return Response(res, 200, true, {
        message: "Menu đã được publish",
        menu,
      });
    } catch (error) {
      console.error("Error publishing menu:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Archive menu
  archive: async (req, res) => {
    try {
      const { id } = req.params;

      const menu = await menuService.archive(id);

      return Response(res, 200, true, {
        message: "Menu đã được archive",
        menu,
      });
    } catch (error) {
      console.error("Error archiving menu:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Xóa menu
  delete: async (req, res) => {
    try {
      const { id } = req.params;

      await menuService.delete(id);

      return Response(res, 200, true, {
        message: "Menu đã được xóa",
      });
    } catch (error) {
      console.error("Error deleting menu:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Copy menu từ ngày khác
  copyFrom: async (req, res) => {
    try {
      const { sourceDate, sourceMealType, targetDate, targetMealType } = req.body;
      const createdBy = req.user?.id;

      if (!sourceDate || !sourceMealType || !targetDate || !targetMealType) {
        return Response(res, 400, false, {
          message: "sourceDate, sourceMealType, targetDate, targetMealType là bắt buộc",
        });
      }

      const menu = await menuService.copyFrom(
        sourceDate,
        sourceMealType,
        targetDate,
        targetMealType,
        createdBy
      );

      return Response(res, 201, true, {
        message: "Copy menu thành công",
        menu,
      });
    } catch (error) {
      console.error("Error copying menu:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // API public cho khách hàng - lấy menu available
  getAvailableMenu: async (req, res) => {
    try {
      const { date, mealType } = req.query;

      if (!date || !mealType) {
        return Response(res, 400, false, {
          message: "date và mealType là bắt buộc",
        });
      }

      const menu = await menuService.getAvailableMenu(date, mealType);

      if (!menu) {
        return Response(res, 404, false, {
          message: "Chưa có menu cho ngày này",
        });
      }

      return Response(res, 200, true, menu);
    } catch (error) {
      console.error("Error getting available menu:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },
};

module.exports = menuController;
