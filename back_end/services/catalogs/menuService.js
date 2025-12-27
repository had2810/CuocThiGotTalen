const DailyMenu = require("../../schemas/catalogs/dailyMenu.model");
const Product = require("../../schemas/catalogs/products.model");

const menuService = {
  // Tạo menu mới
  create: async (data) => {
    const { date, mealType, items, note, createdBy } = data;

    // Kiểm tra xem đã có menu cho ngày và bữa này chưa
    const existing = await DailyMenu.findOne({
      date: new Date(date),
      mealType,
      isDeleted: false,
    });

    if (existing) {
      throw new Error(`Menu cho ${mealType} ngày ${date} đã tồn tại`);
    }

    // Validate products exist
    const productIds = items.map((item) => item.productId);
    const products = await Product.find({
      _id: { $in: productIds },
      isDeleted: false,
    });

    if (products.length !== productIds.length) {
      throw new Error("Một số sản phẩm không tồn tại");
    }

    const menu = new DailyMenu({
      date: new Date(date),
      mealType,
      items: items.map((item) => ({
        productId: item.productId,
        specialPrice: item.specialPrice || null,
        isAvailable: item.isAvailable !== false,
      })),
      note: note || "",
      createdBy,
      status: "draft",
    });

    await menu.save();

    return await DailyMenu.findById(menu._id)
      .populate("items.productId", "name image price category")
      .populate("createdBy", "fullName email");
  },

  // Lấy menu theo ngày và bữa
  getByDateAndMeal: async (date, mealType) => {
    const menu = await DailyMenu.findOne({
      date: new Date(date),
      mealType,
      isDeleted: false,
    })
      .populate("items.productId", "name image price category description")
      .populate("createdBy", "fullName email");

    return menu;
  },

  // Lấy menu theo khoảng ngày
  getByDateRange: async (startDate, endDate, mealType = null) => {
    const filter = {
      date: {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      },
      isDeleted: false,
    };

    if (mealType) {
      filter.mealType = mealType;
    }

    const menus = await DailyMenu.find(filter)
      .populate("items.productId", "name image price category")
      .populate("createdBy", "fullName email")
      .sort({ date: 1, mealType: 1 });

    return menus;
  },

  // Lấy menu theo ID
  getById: async (id) => {
    const menu = await DailyMenu.findOne({ _id: id, isDeleted: false })
      .populate("items.productId", "name image price category description")
      .populate("createdBy", "fullName email");

    if (!menu) {
      throw new Error("Menu không tồn tại");
    }

    return menu;
  },

  // Cập nhật menu
  update: async (id, data) => {
    const menu = await DailyMenu.findOne({ _id: id, isDeleted: false });

    if (!menu) {
      throw new Error("Menu không tồn tại");
    }

    // Nếu update items, validate products
    if (data.items) {
      const productIds = data.items.map((item) => item.productId);
      const products = await Product.find({
        _id: { $in: productIds },
        isDeleted: false,
      });

      if (products.length !== productIds.length) {
        throw new Error("Một số sản phẩm không tồn tại");
      }

      menu.items = data.items.map((item) => ({
        productId: item.productId,
        specialPrice: item.specialPrice || null,
        isAvailable: item.isAvailable !== false,
      }));
    }

    if (data.note !== undefined) menu.note = data.note;
    if (data.status) menu.status = data.status;

    await menu.save();

    return await DailyMenu.findById(menu._id)
      .populate("items.productId", "name image price category")
      .populate("createdBy", "fullName email");
  },

  // Publish menu (chuyển từ draft sang published)
  publish: async (id) => {
    const menu = await DailyMenu.findOne({ _id: id, isDeleted: false });

    if (!menu) {
      throw new Error("Menu không tồn tại");
    }

    menu.status = "published";
    await menu.save();

    return await DailyMenu.findById(menu._id)
      .populate("items.productId", "name image price category")
      .populate("createdBy", "fullName email");
  },

  // Archive menu (chuyển sang archived)
  archive: async (id) => {
    const menu = await DailyMenu.findOne({ _id: id, isDeleted: false });

    if (!menu) {
      throw new Error("Menu không tồn tại");
    }

    menu.status = "archived";
    await menu.save();

    return menu;
  },

  // Soft delete menu
  delete: async (id) => {
    const menu = await DailyMenu.findOne({ _id: id, isDeleted: false });

    if (!menu) {
      throw new Error("Menu không tồn tại");
    }

    menu.isDeleted = true;
    await menu.save();

    return menu;
  },

  // Copy menu từ ngày khác
  copyFrom: async (sourceDate, sourceMealType, targetDate, targetMealType, createdBy) => {
    const sourceMenu = await DailyMenu.findOne({
      date: new Date(sourceDate),
      mealType: sourceMealType,
      isDeleted: false,
    });

    if (!sourceMenu) {
      throw new Error("Menu nguồn không tồn tại");
    }

    // Kiểm tra menu đích đã tồn tại chưa
    const existing = await DailyMenu.findOne({
      date: new Date(targetDate),
      mealType: targetMealType,
      isDeleted: false,
    });

    if (existing) {
      throw new Error(`Menu cho ${targetMealType} ngày ${targetDate} đã tồn tại`);
    }

    const newMenu = new DailyMenu({
      date: new Date(targetDate),
      mealType: targetMealType,
      items: sourceMenu.items.map((item) => ({
        productId: item.productId,
        specialPrice: item.specialPrice,
        isAvailable: item.isAvailable,
      })),
      note: sourceMenu.note,
      createdBy,
      status: "draft",
    });

    await newMenu.save();

    return await DailyMenu.findById(newMenu._id)
      .populate("items.productId", "name image price category")
      .populate("createdBy", "fullName email");
  },

  // Lấy menu available cho khách hàng (chỉ published)
  getAvailableMenu: async (date, mealType) => {
    const menu = await DailyMenu.findOne({
      date: new Date(date),
      mealType,
      status: "published",
      isDeleted: false,
    })
      .populate("items.productId", "name images price category description")
      .lean();

    if (!menu) {
      return null;
    }

    // Filter chỉ lấy items available
    menu.items = menu.items.filter((item) => item.isAvailable);

    return menu;
  },
};

module.exports = menuService;
