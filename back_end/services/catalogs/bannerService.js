const Banner = require("../../schemas/catalogs/banners.model");

const bannerService = {
	list: async (filter = {}, options = {}) => {
		const { page = 1, limit = 20 } = options;
		const skip = (page - 1) * limit;

		const query = { isDeleted: false, ...filter };
		
		const items = await Banner.find(query)
			.sort({ order: 1, createdAt: -1 })
			.skip(skip)
			.limit(limit)
			.lean();
		
		const total = await Banner.countDocuments(query);
		
		return { items, total, page, limit };
	},

	getById: async (id) => {
		return await Banner.findOne({ _id: id, isDeleted: false }).lean();
	},

	create: async (data) => {
		const banner = new Banner(data);
		return await banner.save();
	},

	update: async (id, data) => {
		return await Banner.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
	},

	softDelete: async (id) => {
		return await Banner.findByIdAndUpdate(id, { isDeleted: true }, { new: true }).lean();
	},
};

module.exports = bannerService;
