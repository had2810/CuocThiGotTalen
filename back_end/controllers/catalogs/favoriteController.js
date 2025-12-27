const favoriteService = require("../../services/catalogs/favoriteService");
const reviewService = require("../../services/catalogs/reviewService");
const { Response } = require("../../utils/responseHandler");

const favoriteController = {
	// Lấy danh sách favorites của user
	list: async (req, res) => {
		try {
			const userId = req.query.userId;
			if (!userId) {
				return Response(res, 400, false, { message: "userId is required" });
			}

			const favorites = await favoriteService.list(userId);

			// Transform products giống như productController
			const mappedItems = await Promise.all(
				favorites.map(async (fav) => {
					if (!fav.product || fav.product.isDeleted) return null;

					const { avgRating, count } = await reviewService.getAverageRating(
						fav.product._id
					);

					return {
						id: fav.product._id,
						title: fav.product.name || fav.product.title || "",
						description: fav.product.description || "",
						image:
							fav.product.images && fav.product.images.length
								? fav.product.images[0]
								: null,
						images: fav.product.images || [],
						price: fav.product.price || 0,
						seller: fav.product.seller || "",
						category:
							fav.product.category &&
							(fav.product.category.name || fav.product.category.title)
								? fav.product.category.name || fav.product.category.title
								: fav.product.category || null,
						review: `(${count} Reviews)`,
						rate: avgRating,
						quantity: fav.product.quantity || 1,
						favoritedAt: fav.createdAt,
					};
				})
			);

			const filteredItems = mappedItems.filter((item) => item !== null);

			return Response(res, 200, true, {
				items: filteredItems,
				total: filteredItems.length,
			});
		} catch (error) {
			console.error("❌ Favorite list error:", error);
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Kiểm tra xem product có được favorite không
	check: async (req, res) => {
		try {
			const userId = req.query.userId;
			if (!userId) {
				return Response(res, 400, false, { message: "userId is required" });
			}

			const productId = req.params.productId;
			const isFavorite = await favoriteService.isFavorite(userId, productId);

			return Response(res, 200, true, { isFavorite });
		} catch (error) {
			console.error("❌ Favorite check error:", error);
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Thêm vào favorite
	create: async (req, res) => {
		try {
			const { userId, productId } = req.body;
			if (!userId) {
				return Response(res, 400, false, { message: "userId is required" });
			}
			if (!productId) {
				return Response(res, 400, false, { message: "Product ID is required" });
			}

			const favorite = await favoriteService.create(userId, productId);

			const { avgRating, count } = await reviewService.getAverageRating(
				favorite.product._id
			);

			const mapped = {
				id: favorite.product._id,
				title: favorite.product.name || favorite.product.title || "",
				description: favorite.product.description || "",
				image:
					favorite.product.images && favorite.product.images.length
						? favorite.product.images[0]
						: null,
				images: favorite.product.images || [],
				price: favorite.product.price || 0,
				seller: favorite.product.seller || "",
				category:
					favorite.product.category &&
					(favorite.product.category.name || favorite.product.category.title)
						? favorite.product.category.name || favorite.product.category.title
						: favorite.product.category || null,
				review: `(${count} Reviews)`,
				rate: avgRating,
				quantity: favorite.product.quantity || 1,
			};

			return Response(res, 201, true, mapped);
		} catch (error) {
			console.error("❌ Favorite create error:", error);
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Xóa khỏi favorite
	remove: async (req, res) => {
		try {
			const userId = req.query.userId;
			if (!userId) {
				return Response(res, 400, false, { message: "userId is required" });
			}

			const productId = req.params.productId;
			await favoriteService.remove(userId, productId);

			return Response(res, 200, true, { message: "Removed from favorites" });
		} catch (error) {
			console.error("❌ Favorite remove error:", error);
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Toggle favorite
	toggle: async (req, res) => {
		try {
			const { userId, productId } = req.body;
			if (!userId) {
				return Response(res, 400, false, { message: "userId is required" });
			}
			if (!productId) {
				return Response(res, 400, false, { message: "Product ID is required" });
			}

			const result = await favoriteService.toggle(userId, productId);

			if (result.action === "added" && result.favorite) {
				const { avgRating, count } = await reviewService.getAverageRating(
					result.favorite.product._id
				);

				const mapped = {
					id: result.favorite.product._id,
					title: result.favorite.product.name || result.favorite.product.title || "",
					description: result.favorite.product.description || "",
					image:
						result.favorite.product.images && result.favorite.product.images.length
							? result.favorite.product.images[0]
							: null,
					images: result.favorite.product.images || [],
					price: result.favorite.product.price || 0,
					seller: result.favorite.product.seller || "",
					category:
						result.favorite.product.category &&
						(result.favorite.product.category.name ||
							result.favorite.product.category.title)
							? result.favorite.product.category.name ||
							  result.favorite.product.category.title
							: result.favorite.product.category || null,
					review: `(${count} Reviews)`,
					rate: avgRating,
					quantity: result.favorite.product.quantity || 1,
				};

				return Response(res, 200, true, {
					action: "added",
					isFavorite: true,
					product: mapped,
				});
			} else {
				return Response(res, 200, true, {
					action: "removed",
					isFavorite: false,
					product: null,
				});
			}
		} catch (error) {
			console.error("❌ Favorite toggle error:", error);
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Đếm số lượng favorites
	count: async (req, res) => {
		try {
			const userId = req.query.userId;
			if (!userId) {
				return Response(res, 400, false, { message: "userId is required" });
			}

			const count = await favoriteService.count(userId);
			return Response(res, 200, true, { count });
		} catch (error) {
			console.error("❌ Favorite count error:", error);
			return Response(res, 500, false, { message: error.message });
		}
	},
};

module.exports = favoriteController;

