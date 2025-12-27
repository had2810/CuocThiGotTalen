const bannerService = require("../../services/catalogs/bannerService");
const { Response } = require("../../utils/responseHandler");

const bannerController = {
	list: async (req, res) => {
		try {
			const page = parseInt(req.query.page) || 1;
			const limit = Math.min(parseInt(req.query.limit) || 20, 100);
			const filter = { isActive: true };
			
			const data = await bannerService.list(filter, { page, limit });
			
			const mappedItems = data.items.map((b) => ({
				id: b._id,
				title: b.title,
				description: b.description || "",
				image: b.image,
				link: b.link || null,
				order: b.order || 0,
				isActive: b.isActive,
			}));
			
			return Response(res, 200, true, { 
				items: mappedItems, 
				total: data.total, 
				page: data.page, 
				limit: data.limit 
			});
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	get: async (req, res) => {
		try {
			const banner = await bannerService.getById(req.params.id);
			if (!banner || banner.isDeleted) {
				return Response(res, 404, false, { message: "Banner not found" });
			}
			
			const mapped = {
				id: banner._id,
				title: banner.title,
				description: banner.description || "",
				image: banner.image,
				link: banner.link || null,
				order: banner.order || 0,
			};
			
			return Response(res, 200, true, mapped);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	create: async (req, res) => {
		try {
			const { title, description, image, link, order, isActive } = req.body;
			
			if (!title) return Response(res, 400, false, { message: "Title is required" });
			if (!image) return Response(res, 400, false, { message: "Image is required" });
			
			const created = await bannerService.create({ 
				title, 
				description, 
				image, 
				link, 
				order: order || 0,
				isActive: isActive !== false 
			});
			
			return Response(res, 201, true, created);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	update: async (req, res) => {
		try {
			const updated = await bannerService.update(req.params.id, req.body);
			return Response(res, 200, true, updated);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	remove: async (req, res) => {
		try {
			await bannerService.softDelete(req.params.id);
			return Response(res, 200, true, { message: "Banner deleted" });
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},
};

module.exports = bannerController;
