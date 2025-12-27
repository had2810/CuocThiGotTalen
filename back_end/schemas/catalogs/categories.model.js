const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
	{
		name: { type: String, required: true, trim: true },
		slug: { type: String, required: false, index: true, unique: true, sparse: true },
		description: { type: String, required: false },
		image_url: { type: String, required: false },
		parent: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null },
		isActive: { type: Boolean, default: true },
		isDeleted: { type: Boolean, default: false },
	},
	{ timestamps: true }
);

// Simple slug generator when missing
categorySchema.pre("save", function (next) {
	try {
		if (!this.slug && this.name) {
			this.slug = this.name
				.toString()
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, "-")
				.replace(/(^-|-$)/g, "");
		}
		next();
	} catch (err) {
		next(err);
	}
});

const Category = mongoose.model("Category", categorySchema);
module.exports = Category;
