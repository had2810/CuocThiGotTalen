const orderService = require("../../services/payments/orderService");
const { Response } = require("../../utils/responseHandler");

const orderController = {
  // List orders
  list: async (req, res) => {
    try {
      const { userId, status, page, limit } = req.query;
      
      const filter = {};
      if (userId) filter.userId = userId;
      if (status) filter.orderStatus = status;

      if (page || limit) {
        const data = await orderService.paginate({ 
          page: parseInt(page) || 1, 
          limit: parseInt(limit) || 20, 
          filter 
        });
        return Response(res, 200, true, data);
      }

      const items = await orderService.list(filter);
      return Response(res, 200, true, items);
    } catch (error) {
      console.error("Error getting orders:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Get order by ID
  get: async (req, res) => {
    try {
      const order = await orderService.getById(req.params.id);
      if (!order) {
        return Response(res, 404, false, { message: "Order not found" });
      }
      return Response(res, 200, true, order);
    } catch (error) {
      console.error("Error getting order:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Create new order
  create: async (req, res) => {
    try {
      const { 
        userId, 
        items, 
        totalAmount, 
        paymentMethod, 
        deliveryInfo, 
        note,
        pickupDate,
        slotId,
        mealType,
        couponCode,
        pointsToUse
      } = req.body;
      
      // Validation
      if (!userId) {
        return Response(res, 400, false, { message: "userId is required" });
      }
      if (!items || items.length === 0) {
        return Response(res, 400, false, { message: "items is required" });
      }
      if (!totalAmount) {
        return Response(res, 400, false, { message: "totalAmount is required" });
      }
      if (!pickupDate) {
        return Response(res, 400, false, { message: "pickupDate is required" });
      }
      if (!slotId) {
        return Response(res, 400, false, { message: "slotId (pickup time slot) is required" });
      }
      if (!mealType || !['breakfast', 'lunch'].includes(mealType)) {
        return Response(res, 400, false, { message: "mealType must be 'breakfast' or 'lunch'" });
      }

      const order = await orderService.create({
        userId,
        items,
        totalAmount,
        paymentMethod: paymentMethod || "COD",
        deliveryInfo,
        note,
        pickupDate,
        slotId,
        mealType,
        couponCode,
        pointsToUse
      });

      return Response(res, 201, true, {
        message: "Order created successfully",
        order
      });
    } catch (error) {
      console.error("Error creating order:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Update order status
  updateStatus: async (req, res) => {
    try {
      const { status, note } = req.body;
      
      const validStatuses = ["Pending", "Confirmed", "Delivered", "Cancelled"];
      if (!validStatuses.includes(status)) {
        return Response(res, 400, false, { message: "Invalid status" });
      }

      const order = await orderService.updateStatus(req.params.id, status, note);
      if (!order) {
        return Response(res, 404, false, { message: "Order not found" });
      }

      return Response(res, 200, true, {
        message: "Order status updated successfully",
        order
      });
    } catch (error) {
      console.error("Error updating order status:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Update payment status
  updatePaymentStatus: async (req, res) => {
    try {
      const { paymentStatus, paidAt } = req.body;
      
      const validStatuses = ["Pending", "Paid", "Failed", "Refunded"];
      if (!validStatuses.includes(paymentStatus)) {
        return Response(res, 400, false, { message: "Invalid payment status" });
      }

      const order = await orderService.updatePaymentStatus(req.params.id, paymentStatus, paidAt);
      if (!order) {
        return Response(res, 404, false, { message: "Order not found" });
      }

      return Response(res, 200, true, {
        message: "Payment status updated successfully",
        order
      });
    } catch (error) {
      console.error("Error updating payment status:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Delete order (soft delete)
  remove: async (req, res) => {
    try {
      await orderService.remove(req.params.id);
      return Response(res, 200, true, { message: "Order deleted successfully" });
    } catch (error) {
      console.error("Error deleting order:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Get user's orders
  getUserOrders: async (req, res) => {
    try {
      const orders = await orderService.getByUserId(req.params.userId);
      return Response(res, 200, true, orders);
    } catch (error) {
      console.error("Error getting user orders:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },
  
  // Quét QR code và đánh dấu đã sử dụng (Delivered)
  scanQRCode: async (req, res) => {
    try {
      const { orderCode } = req.body;
      
      console.log(`🔍 Scan QR request received for orderCode: ${orderCode}`);
      
      if (!orderCode) {
        console.log(`❌ Missing orderCode in request`);
        return Response(res, 400, false, { message: "orderCode is required" });
      }
      
      const order = await orderService.scanQRCode(orderCode);
      
      console.log(`✅ QR scan completed successfully for order: ${orderCode}`);
      return Response(res, 200, true, {
        message: "Order marked as delivered successfully",
        order
      });
    } catch (error) {
      console.error("❌ Error scanning QR code:", error.message);
      console.error("   Full error:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Lấy QR Code URL của đơn hàng
  getQRCode: async (req, res) => {
    try {
      const orderId = req.params.id;
      
      console.log(`📱 Getting QR code for order: ${orderId}`);
      
      const order = await orderService.getById(orderId);
      
      if (!order) {
        return Response(res, 404, false, { message: "Order not found" });
      }
      
      if (!order.qrCodeUrl) {
        return Response(res, 404, false, { 
          message: "QR code not generated yet. Please complete payment first." 
        });
      }
      
      console.log(`✅ QR code found: ${order.qrCodeUrl}`);
      return Response(res, 200, true, {
        qrCodeUrl: order.qrCodeUrl,
        orderCode: order.orderCode,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus
      });
    } catch (error) {
      console.error("❌ Error getting QR code:", error.message);
      return Response(res, 500, false, { message: error.message });
    }
  },
};

module.exports = orderController;

