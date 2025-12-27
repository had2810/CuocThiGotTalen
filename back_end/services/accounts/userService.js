const User = require("../../schemas/accounts/user.model");

const userService = {
	// List users with pagination
	list: async (filter = {}) => {
		return await User.find({ isDeleted: false, ...filter })
			.populate("role", "role")
			.select("-password")
			.sort({ createdAt: -1 });
	},

	paginate: async ({ page = 1, limit = 20, filter = {} }) => {
		const skip = (page - 1) * limit;
		const items = await User.find({ isDeleted: false, ...filter })
			.populate("role", "role")
			.select("-password")
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(limit);
		const total = await User.countDocuments({ isDeleted: false, ...filter });
		return { items, total, page, limit };
	},

	// Get user by ID
	getById: async (id) => {
		return await User.findOne({ _id: id, isDeleted: false })
			.populate("role", "role")
			.select("-password");
	},

	// Get user by email
	getByEmail: async (email) => {
		return await User.findOne({ email, isDeleted: false })
			.populate("role", "role")
			.select("-password");
	},

	// Create new user
	create: async (data) => {
		const user = new User(data);
		await user.save();
		return await User.findById(user._id).populate("role", "role").select("-password");
	},

	// Update user
	update: async (id, data) => {
		// Don't allow direct password update here (use change password endpoint)
		delete data.password;
		await User.findByIdAndUpdate(id, data, { new: true });
		return await User.findById(id).populate("role", "role").select("-password");
	},

	// Soft delete user
	remove: async (id) => {
		return await User.findByIdAndUpdate(id, { isDeleted: true }, { new: true });
	},

	// Change user status
	changeStatus: async (id, status) => {
		return await User.findByIdAndUpdate(id, { status }, { new: true }).select("-password");
	},
};

module.exports = userService;
