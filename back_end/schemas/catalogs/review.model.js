const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: false }, // Cho phép review không cần order
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: false },
    images: { type: [String], default: [] }, // Mảng URL ảnh từ Cloudinary
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Index để query nhanh reviews của 1 product
reviewSchema.index({ product: 1, isDeleted: 1 });
reviewSchema.index({ user: 1, product: 1, order: 1 }); // Unique: 1 user chỉ review 1 product 1 lần per order
reviewSchema.index({ order: 1 }); // Query reviews theo order

const Review = mongoose.model("Review", reviewSchema);
module.exports = Review;
