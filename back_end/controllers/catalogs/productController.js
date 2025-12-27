const productsService = require("../../services/catalogs/productsService");
const reviewService = require("../../services/catalogs/reviewService");
const { Response } = require("../../utils/responseHandler");

const productController = {
	list: async (req, res) => {
		try {
			const page = parseInt(req.query.page) || 1;
			const limit = Math.min(parseInt(req.query.limit) || 20, 100);
			const sortBy = req.query.sortBy || 'createdAt';
			const order = req.query.order || 'desc';
			const filter = {};
			if (req.query.active) filter.isActive = req.query.active === "true";
			
			// Filter by category
			if (req.query.category) filter.category = req.query.category;
			
			// Search by name or description
			if (req.query.q) {
				const searchText = req.query.q.trim();
				filter.$or = [
					{ name: { $regex: searchText, $options: "i" } },
					{ description: { $regex: searchText, $options: "i" } }
				];
			}
			
			const data = await productsService.list(filter, { page, limit, sortBy, order });
			
			// Transform products and calculate dynamic ratings from Review table
			const mappedItems = await Promise.all(
				data.items.map(async (p) => {
					const { avgRating, count } = await reviewService.getAverageRating(p._id);
					return {
						_id: p._id,
						id: p._id,
						name: p.name,
						slug: p.slug,
						description: p.description || "",
						category: p.category || null,
						price: p.price || 0,
						originalPrice: p.originalPrice || null,
						discount: p.discount || 0,
						images: p.images || [],
						status: p.status,
						isActive: p.isActive,
						soldCount: p.soldCount || 0,
						review: `(${count} Reviews)`,
						rate: avgRating,
						createdAt: p.createdAt,
						updatedAt: p.updatedAt,
					};
				})
			);
			
			return Response(res, 200, true, { items: mappedItems, total: data.total, page: data.page, limit: data.limit });
		} catch (error) {
			console.error("❌ Product list error:", error);
			return Response(res, 500, false, { message: error.message });
		}
	},

  get: async (req, res) => {
    try {
      const product = await productsService.getById(req.params.id);
      if (!product || product.isDeleted) return Response(res, 404, false, { message: "Product not found" });
      
      // Tính rating và số lượng reviews từ bảng Review
      const reviewService = require("../../services/catalogs/reviewService");
      const { avgRating, count } = await reviewService.getAverageRating(product._id);
      
      const mapped = {
        _id: product._id,
        id: product._id,
        name: product.name,
        slug: product.slug,
        description: product.description || "",
        category: product.category || null,
        price: product.price || 0,
        originalPrice: product.originalPrice || null,
        discount: product.discount || 0,
        images: product.images || [],
        status: product.status,
        isActive: product.isActive,
        soldCount: product.soldCount || 0,
        review: `(${count} Reviews)`,
        rate: avgRating,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
      };
      return Response(res, 200, true, mapped);
    } catch (error) {
      return Response(res, 500, false, { message: error.message });
    }
  },	create: async (req, res) => {
		try {
			const { name, description, category, price, originalPrice, discount, images, status } = req.body;
			if (!name) return Response(res, 400, false, { message: "Name is required" });
			if (typeof price === "undefined") return Response(res, 400, false, { message: "Price is required" });
			const created = await productsService.create({ 
				name, 
				description, 
				category: category || null, 
				price,
				originalPrice: originalPrice || null,
				discount: discount || 0,
				images: images || [], 
				status: status || "active"
			});
			return Response(res, 201, true, created);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	update: async (req, res) => {
		try {
			const updated = await productsService.update(req.params.id, req.body);
			return Response(res, 200, true, updated);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	remove: async (req, res) => {
		try {
			await productsService.softDelete(req.params.id);
			return Response(res, 200, true, { message: "Product deleted" });
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},
};

module.exports = productController;
