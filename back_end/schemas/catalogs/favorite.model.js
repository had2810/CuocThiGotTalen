const mongoose = require("mongoose");

const favoriteSchema = new mongoose.Schema(
	{
		user: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
			index: true,
		},
		product: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Product",
			required: true,
			index: true,
		},
		isDeleted: { type: Boolean, default: false },
	},
	{ timestamps: true }
);

// Compound index để đảm bảo mỗi user chỉ có thể favorite 1 product 1 lần
favoriteSchema.index({ user: 1, product: 1 }, { unique: true });

const Favorite = mongoose.model("Favorite", favoriteSchema);
module.exports = Favorite;

