const Order = require("../../schemas/payments/order.model");

const kitchenService = {
  // Get active kitchen orders (Confirmed, Preparing, Ready)
  getActiveOrders: async () => {
    const orders = await Order.find({
      isDeleted: false,
      orderStatus: { $in: ["Confirmed", "Preparing", "Ready"] },
      paymentStatus: "Paid", // Chỉ hiển thị đơn đã thanh toán
    })
      .populate("userId", "fullName phone")
      .populate("items.productId", "name image")
      .sort({ createdAt: 1 }); // Đơn cũ nhất lên đầu (FIFO)

    return orders;
  },

  // Get orders by status for kitchen display
  getOrdersByStatus: async (status) => {
    const validStatuses = ["Confirmed", "Preparing", "Ready"];
    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid kitchen status: ${status}`);
    }

    const orders = await Order.find({
      isDeleted: false,
      orderStatus: status,
      paymentStatus: "Paid",
    })
      .populate("userId", "fullName phone")
      .populate("items.productId", "name image")
      .sort({ createdAt: 1 });

    return orders;
  },

  // Update kitchen order status
  updateKitchenStatus: async (orderId, newStatus, note) => {
    const validTransitions = {
      Confirmed: ["Preparing", "Cancelled"],
      Preparing: ["Ready", "Cancelled"],
      Ready: ["Delivered", "Cancelled"],
    };

    const order = await Order.findOne({
      _id: orderId,
      isDeleted: false,
      paymentStatus: "Paid",
    });

    if (!order) {
      throw new Error("Order not found or not paid");
    }

    const allowedStatuses = validTransitions[order.orderStatus];
    if (!allowedStatuses || !allowedStatuses.includes(newStatus)) {
      throw new Error(
        `Cannot transition from ${order.orderStatus} to ${newStatus}`
      );
    }

    order.orderStatus = newStatus;
    order.statusLog.push({
      status: newStatus,
      time: new Date(),
      note: note || `Kitchen updated: ${newStatus}`,
    });

    // Update timestamps
    if (newStatus === "Ready") {
      order.readyAt = new Date();
    } else if (newStatus === "Delivered") {
      order.deliveredAt = new Date();
    }

    await order.save();

    // Send real-time update to kitchen displays
    try {
      const { getIO } = require("../../socket");
      const io = getIO();
      io.to("kitchen_room").emit("order_status_updated", {
        orderId: order._id,
        orderCode: order.orderCode,
        oldStatus: order.orderStatus,
        newStatus,
        timestamp: new Date(),
      });
      console.log(`📡 Sent kitchen status update for ${order.orderCode}`);
    } catch (error) {
      console.log(`⚠️ Socket not available for kitchen update`);
    }

    return await Order.findById(order._id)
      .populate("userId", "fullName phone")
      .populate("items.productId", "name image");
  },

  // Get kitchen statistics
  getKitchenStats: async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [confirmed, preparing, ready, completedToday] = await Promise.all([
      Order.countDocuments({
        orderStatus: "Confirmed",
        paymentStatus: "Paid",
        isDeleted: false,
      }),
      Order.countDocuments({
        orderStatus: "Preparing",
        paymentStatus: "Paid",
        isDeleted: false,
      }),
      Order.countDocuments({
        orderStatus: "Ready",
        paymentStatus: "Paid",
        isDeleted: false,
      }),
      Order.countDocuments({
        orderStatus: "Delivered",
        deliveredAt: { $gte: today },
        isDeleted: false,
      }),
    ]);

    return {
      confirmed,
      preparing,
      ready,
      completedToday,
      totalActive: confirmed + preparing + ready,
    };
  },

  // Get estimated wait time based on current queue
  getEstimatedWaitTime: async () => {
    const activeOrders = await Order.countDocuments({
      orderStatus: { $in: ["Confirmed", "Preparing"] },
      paymentStatus: "Paid",
      isDeleted: false,
    });

    // Estimate 5 minutes per order (customize based on your kitchen)
    const minutesPerOrder = 5;
    const estimatedMinutes = activeOrders * minutesPerOrder;

    return {
      activeOrders,
      estimatedMinutes,
      estimatedTime: `${estimatedMinutes} phút`,
    };
  },
};

module.exports = kitchenService;
