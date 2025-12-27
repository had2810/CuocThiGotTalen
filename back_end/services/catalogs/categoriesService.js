const Category = require("../../schemas/catalogs/categories.model");

const categoriesService = {
  list: async (filter = {}) => {
    const q = { isDeleted: { $ne: true }, ...filter };
    return await Category.find(q).sort({ createdAt: -1 });
  },

  paginate: async ({ page = 1, limit = 20, filter = {} } = {}) => {
    const skip = (page - 1) * limit;
    const q = { isDeleted: { $ne: true }, ...filter };
    const [items, total] = await Promise.all([
      Category.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Category.countDocuments(q),
    ]);
    return { items, total, page, limit };
  },

  getById: async (id) => {
    return await Category.findById(id);
  },

  create: async (data) => {
    const cat = new Category(data);
    await cat.save();
    return cat;
  },

  update: async (id, data) => {
    const cat = await Category.findById(id);
    if (!cat || cat.isDeleted) throw new Error("Category not found");
    Object.assign(cat, data);
    await cat.save();
    return cat;
  },

  softDelete: async (id) => {
    const cat = await Category.findById(id);
    if (!cat || cat.isDeleted) throw new Error("Category not found");
    cat.isDeleted = true;
    await cat.save();
    return true;
  },
};

module.exports = categoriesService;
