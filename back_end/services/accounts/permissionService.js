const Permission = require("../../schemas/accounts/permissions.model");

const permissionService = {
	// List all permissions
	list: async (filter = {}) => {
		return await Permission.find({ isDeleted: false, ...filter }).sort({ createdAt: -1 });
	},

	// Get permission by ID
	getById: async (id) => {
		return await Permission.findOne({ _id: id, isDeleted: false });
	},

	// Get permission by role name
	getByRole: async (role) => {
		return await Permission.findOne({ role, isDeleted: false });
	},

	// Create new permission
	create: async (data) => {
		const permission = new Permission(data);
		return await permission.save();
	},

	// Update permission
	update: async (id, data) => {
		return await Permission.findByIdAndUpdate(id, data, { new: true });
	},

	// Soft delete permission
	remove: async (id) => {
		return await Permission.findByIdAndUpdate(id, { isDeleted: true }, { new: true });
	},
};

module.exports = permissionService;
