const Favorite = require("../../schemas/catalogs/favorite.model");

const favoriteService = {
	// Lấy danh sách favorites của user
	list: async (userId, filter = {}) => {
		const q = {
			user: userId,
			isDeleted: { $ne: true },
			...filter,
		};
		return await Favorite.find(q)
			.populate("product")
			.populate({
				path: "product",
				populate: { path: "category" },
			})
			.sort({ createdAt: -1 });
	},

	// Kiểm tra xem product đã được favorite chưa
	isFavorite: async (userId, productId) => {
		const favorite = await Favorite.findOne({
			user: userId,
			product: productId,
			isDeleted: { $ne: true },
		});
		return !!favorite;
	},

	// Thêm vào favorite
	create: async (userId, productId) => {
		// Kiểm tra xem đã tồn tại chưa
		const existing = await Favorite.findOne({
			user: userId,
			product: productId,
			isDeleted: { $ne: true },
		});

		if (existing) {
			// Nếu đã tồn tại nhưng bị soft delete, restore lại
			if (existing.isDeleted) {
				existing.isDeleted = false;
				await existing.save();
				return existing;
			}
			// Nếu đã tồn tại và không bị delete, return existing
			return existing;
		}

		// Nếu chưa tồn tại, tạo mới
		const favorite = new Favorite({
			user: userId,
			product: productId,
		});
		await favorite.save();
		return await Favorite.findById(favorite._id)
			.populate("product")
			.populate({
				path: "product",
				populate: { path: "category" },
			});
	},

	// Xóa khỏi favorite (soft delete)
	remove: async (userId, productId) => {
		const favorite = await Favorite.findOne({
			user: userId,
			product: productId,
			isDeleted: { $ne: true },
		});

		if (!favorite) {
			throw new Error("Favorite not found");
		}

		favorite.isDeleted = true;
		await favorite.save();
		return true;
	},

	// Toggle favorite (thêm nếu chưa có, xóa nếu đã có)
	toggle: async (userId, productId) => {
		const existing = await Favorite.findOne({
			user: userId,
			product: productId,
		});

		if (existing && !existing.isDeleted) {
			// Nếu đã tồn tại và chưa bị delete, xóa nó
			existing.isDeleted = true;
			await existing.save();
			return { action: "removed", favorite: null };
		} else if (existing && existing.isDeleted) {
			// Nếu đã tồn tại nhưng bị delete, restore lại
			existing.isDeleted = false;
			await existing.save();
			const restored = await Favorite.findById(existing._id)
				.populate("product")
				.populate({
					path: "product",
					populate: { path: "category" },
				});
			return { action: "added", favorite: restored };
		} else {
			// Nếu chưa tồn tại, tạo mới
			const favorite = new Favorite({
				user: userId,
				product: productId,
			});
			await favorite.save();
			const newFavorite = await Favorite.findById(favorite._id)
				.populate("product")
				.populate({
					path: "product",
					populate: { path: "category" },
				});
			return { action: "added", favorite: newFavorite };
		}
	},

	// Đếm số lượng favorites của user
	count: async (userId) => {
		return await Favorite.countDocuments({
			user: userId,
			isDeleted: { $ne: true },
		});
	},
};

module.exports = favoriteService;

