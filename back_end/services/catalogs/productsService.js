const Product = require("../../schemas/catalogs/products.model");
const Order = require("../../schemas/payments/order.model");
const mongoose = require("mongoose");

const productsService = {
  // Helper function để tính số lượng đã bán
  calculateSoldCount: async (productId) => {
    try {
      // Convert productId to ObjectId nếu là string
      const objectId = typeof productId === 'string' 
        ? new mongoose.Types.ObjectId(productId) 
        : productId;
      
      const result = await Order.aggregate([
        {
          $match: {
            paymentStatus: "Paid",
            isDeleted: { $ne: true },
          },
        },
        { $unwind: "$items" },
        {
          $match: {
            "items.productId": objectId,
          },
        },
        {
          $group: {
            _id: "$items.productId",
            totalSold: { $sum: "$items.quantity" },
          },
        },
      ]);
      return result.length > 0 ? result[0].totalSold : 0;
    } catch (error) {
      console.error("Error calculating sold count:", error);
      return 0;
    }
  },

  list: async (filter = {}, { page = 1, limit = 20, sortBy = 'createdAt', order = 'desc' } = {}) => {
    const skip = (page - 1) * limit;
    const q = { isDeleted: { $ne: true }, ...filter };
    
    // Build sort object
    const sortOrder = order === 'asc' ? 1 : -1;
    const sortObj = {};
    sortObj[sortBy] = sortOrder;
    
    const [items, total] = await Promise.all([
      Product.find(q).populate("category").sort(sortObj).skip(skip).limit(limit),
      Product.countDocuments(q),
    ]);
    
    // Add soldCount to each product
    const itemsWithSoldCount = await Promise.all(
      items.map(async (item) => {
        const soldCount = await productsService.calculateSoldCount(item._id);
        return {
          ...item.toObject(),
          soldCount,
        };
      })
    );
    
    return { items: itemsWithSoldCount, total, page, limit };
  },

  getById: async (id) => {
    const product = await Product.findById(id).populate("category");
    if (!product) return null;
    
    const soldCount = await productsService.calculateSoldCount(product._id);
    return {
      ...product.toObject(),
      soldCount,
    };
  },

  create: async (data) => {
    const p = new Product(data);
    await p.save();
    return await Product.findById(p._id).populate("category");
  },

  update: async (id, data) => {
    const product = await Product.findById(id);
    if (!product || product.isDeleted) throw new Error("Product not found");
    Object.assign(product, data);
    await product.save();
    return await Product.findById(product._id).populate("category");
  },

  softDelete: async (id) => {
    const product = await Product.findById(id);
    if (!product || product.isDeleted) throw new Error("Product not found");
    product.isDeleted = true;
    await product.save();
    return true;
  },
};

module.exports = productsService;
