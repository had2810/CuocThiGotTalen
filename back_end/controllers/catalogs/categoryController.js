const categoriesService = require("../../services/catalogs/categoriesService");
const { Response } = require("../../utils/responseHandler");

const categoryController = {
	list: async (req, res) => {
		try {
			if (req.query.page || req.query.limit) {
				const page = parseInt(req.query.page) || 1;
				const limit = Math.min(parseInt(req.query.limit) || 20, 100);
				const data = await categoriesService.paginate({ page, limit, filter: {} });
				return Response(res, 200, true, data);
			}
			const filter = {};
			if (req.query.active) filter.isActive = req.query.active === "true";
				const items = await categoriesService.list(filter);
					return Response(res, 200, true, items);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	get: async (req, res) => {
		try {
			const category = await categoriesService.getById(req.params.id);
			if (!category || category.isDeleted) return Response(res, 404, false, { message: "Category not found" });
				return Response(res, 200, true, category);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	create: async (req, res) => {
		try {
			const { name, description, parent, image_url } = req.body;
			if (!name) return Response(res, 400, false, { message: "Name is required" });
			const cat = await categoriesService.create({ 
				name, 
				description, 
				parent: parent || null,
				image_url: image_url || null
			});
			return Response(res, 201, true, cat);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	update: async (req, res) => {
		try {
			const updated = await categoriesService.update(req.params.id, req.body);
			return Response(res, 200, true, updated);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	remove: async (req, res) => {
		try {
			await categoriesService.softDelete(req.params.id);
			return Response(res, 200, true, { message: "Category deleted" });
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},
};

module.exports = categoryController;
