const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
	{
		name: { type: String, required: true, trim: true },
		slug: { type: String, required: false, index: true, unique: true, sparse: true },
		description: { type: String, required: false },
		category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: false },
		price: { type: Number, required: true, default: 0 },
		originalPrice: { type: Number, required: false }, // Giá gốc trước khi giảm
		discount: { type: Number, required: false, min: 0, max: 100, default: 0 }, // % giảm giá
		images: [{ type: String }],
		status: { type: String, enum: ["active", "inactive"], default: "active" },
		isActive: { type: Boolean, default: true },
		isDeleted: { type: Boolean, default: false },
	},
	{ timestamps: true }
);

productSchema.pre("save", function (next) {
	try {
		if (!this.slug && this.name) {
			this.slug = this.name
				.toString()
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, "-")
				.replace(/(^-|-$)/g, "");
		}
		// Đồng bộ isActive với status
		this.isActive = this.status === "active";
		
		next();
	} catch (err) {
		next(err);
	}
});

// Virtual field: số lượng reviews
productSchema.virtual("reviewCount", {
	ref: "Review",
	localField: "_id",
	foreignField: "product",
	count: true,
	match: { isDeleted: { $ne: true } },
});

// Virtual field: populate reviews
productSchema.virtual("reviews", {
	ref: "Review",
	localField: "_id",
	foreignField: "product",
	match: { isDeleted: { $ne: true } },
});

// Đảm bảo virtuals được serialize khi toJSON/toObject
productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });

const Product = mongoose.model("Product", productSchema);
module.exports = Product;
