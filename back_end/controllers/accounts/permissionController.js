const permissionService = require("../../services/accounts/permissionService");
const { Response } = require("../../utils/responseHandler");

const permissionController = {
	// List permissions
	list: async (req, res) => {
		try {
			const items = await permissionService.list();
			return Response(res, 200, true, items);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Get permission by ID
	get: async (req, res) => {
		try {
			const permission = await permissionService.getById(req.params.id);
			if (!permission || permission.isDeleted) {
				return Response(res, 404, false, { message: "Permission not found" });
			}
			return Response(res, 200, true, permission);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Create new permission
	create: async (req, res) => {
		try {
			const { role } = req.body;
			
			if (!role) return Response(res, 400, false, { message: "Role is required" });

			// Check if role already exists
			const existingPermission = await permissionService.getByRole(role);
			if (existingPermission) {
				return Response(res, 400, false, { message: "Role already exists" });
			}

			const permission = await permissionService.create({ role });
			return Response(res, 201, true, permission);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Update permission
	update: async (req, res) => {
		try {
			const permission = await permissionService.update(req.params.id, req.body);
			return Response(res, 200, true, permission);
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},

	// Delete permission (soft delete)
	remove: async (req, res) => {
		try {
			await permissionService.remove(req.params.id);
			return Response(res, 200, true, { message: "Permission deleted successfully" });
		} catch (error) {
			return Response(res, 500, false, { message: error.message });
		}
	},
};

module.exports = permissionController;
