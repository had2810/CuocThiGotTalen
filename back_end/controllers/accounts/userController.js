const userService = require("../../services/accounts/userService");
const { Response } = require("../../utils/responseHandler");

const userController = {
	// List users
	list: async (req, res) => {
		try {
			if (req.query.page || req.query.limit) {
				const page = parseInt(req.query.page) || 1;
				const limit = Math.min(parseInt(req.query.limit) || 20, 100);
				const filter = {};
				if (req.query.status) filter.status = req.query.status;
				if (req.query.role) filter.role = req.query.role;
				const data = await userService.paginate({ page, limit, filter });
				return Response(res, 200, true, data);
			}
			const filter = {};
			if (req.query.status) filter.status = req.query.status;
			if (req.query.role) filter.role = req.query.role;
			const items = await userService.list(filter);
			return Response(res, 200, true, items);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Get user by ID
	get: async (req, res) => {
		try {
			const user = await userService.getById(req.params.id);
			if (!user || user.isDeleted) {
				return Response(res, 404, false, { message: "User not found" });
			}
			return Response(res, 200, true, user);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Create new user
	create: async (req, res) => {
		try {
			const { fullName, email, password, role, status, avatar_url } = req.body;
			
			if (!email) return Response(res, 400, false, { message: "Email is required" });
			if (!password) return Response(res, 400, false, { message: "Password is required" });
			if (!role) return Response(res, 400, false, { message: "Role is required" });

			// Check if email already exists
			const existingUser = await userService.getByEmail(email);
			if (existingUser) {
				return Response(res, 400, false, { message: "Email already exists" });
			}

			const user = await userService.create({
				fullName,
				email,
				password,
				role,
				status: status || "active",
				avatar_url,
			});
			return Response(res, 201, true, user);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Update user
	update: async (req, res) => {
		try {
			const user = await userService.update(req.params.id, req.body);
			return Response(res, 200, true, user);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Delete user (soft delete)
	remove: async (req, res) => {
		try {
			await userService.remove(req.params.id);
			return Response(res, 200, true, { message: "User deleted successfully" });
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Change user status
	changeStatus: async (req, res) => {
		try {
			const { status } = req.body;
			if (!status || !["active", "inactive"].includes(status)) {
				return Response(res, 400, false, { message: "Invalid status" });
			}
			const user = await userService.changeStatus(req.params.id, status);
			return Response(res, 200, true, user);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Get loyalty points
	getLoyaltyPoints: async (req, res) => {
		try {
			const user = await userService.getById(req.params.id);
			if (!user || user.isDeleted) {
				return Response(res, 404, false, { message: "User not found" });
			}
			return Response(res, 200, true, { 
				loyaltyPoints: user.loyaltyPoints || 0,
				userId: user.id 
			});
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},
};

module.exports = userController;
