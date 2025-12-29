const kitchenService = require("../../services/kitchen/kitchenService");
const { Response } = require("../../utils/responseHandler");

const kitchenController = {
  // Get all active kitchen orders
  getActiveOrders: async (req, res) => {
    try {
      const orders = await kitchenService.getActiveOrders();
      return Response(res, 200, true, orders);
    } catch (error) {
      console.error("Error getting active kitchen orders:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Get orders by status
  getOrdersByStatus: async (req, res) => {
    try {
      const { status } = req.params;
      const orders = await kitchenService.getOrdersByStatus(status);
      return Response(res, 200, true, orders);
    } catch (error) {
      console.error("Error getting orders by status:", error);
      return Response(res, 400, false, { message: error.message });
    }
  },

  // Update order status from kitchen
  updateStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status, note } = req.body;

      if (!status) {
        return Response(res, 400, false, { message: "Status is required" });
      }

      const order = await kitchenService.updateKitchenStatus(id, status, note);
      return Response(res, 200, true, {
        message: "Order status updated successfully",
        order,
      });
    } catch (error) {
      console.error("Error updating kitchen order status:", error);
      return Response(res, 400, false, { message: error.message });
    }
  },

  // Get kitchen statistics
  getStats: async (req, res) => {
    try {
      const stats = await kitchenService.getKitchenStats();
      return Response(res, 200, true, stats);
    } catch (error) {
      console.error("Error getting kitchen stats:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Get estimated wait time
  getWaitTime: async (req, res) => {
    try {
      const waitTime = await kitchenService.getEstimatedWaitTime();
      return Response(res, 200, true, waitTime);
    } catch (error) {
      console.error("Error getting wait time:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Bulk update order statuses
  bulkUpdateStatus: async (req, res) => {
    try {
      const { orderIds, status, note } = req.body;

      if (!orderIds || !status) {
        return Response(res, 400, false, {
          message: "orderIds and status are required",
        });
      }

      const results = await kitchenService.bulkUpdateStatus(
        orderIds,
        status,
        note
      );

      return Response(res, 200, true, {
        message: `Bulk update completed: ${results.success.length} succeeded, ${results.failed.length} failed`,
        results,
      });
    } catch (error) {
      console.error("Error bulk updating kitchen orders:", error);
      return Response(res, 400, false, { message: error.message });
    }
  },
};

module.exports = kitchenController;
