const Order = require("../../schemas/payments/order.model");
const User = require("../../schemas/accounts/user.model");
const Product = require("../../schemas/catalogs/products.model");
const DailyMenu = require("../../schemas/catalogs/dailyMenu.model");
const notificationService = require("../notifications/notificationService");
const couponService = require("../coupons/couponService");
const businessHoursService = require("../settings/businessHoursService");
const timeSlotService = require("../settings/timeSlotService");

const orderService = {
  // List orders with pagination
  list: async (filter = {}) => {
    return await Order.find({ isDeleted: false, ...filter })
      .populate("userId", "fullName email")
      .populate("items.productId", "name image price")
      .populate("pickupSlot", "name startTime endTime")
      .sort({ createdAt: -1 });
  },

  paginate: async ({ page = 1, limit = 20, filter = {} }) => {
    const skip = (page - 1) * limit;
    const items = await Order.find({ isDeleted: false, ...filter })
      .populate("userId", "fullName email")
      .populate("items.productId", "name image price")
      .populate("pickupSlot", "name startTime endTime")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    const total = await Order.countDocuments({ isDeleted: false, ...filter });
    return { items, total, page, limit };
  },

  // Get order by ID
  getById: async (id) => {
    return await Order.findOne({ _id: id, isDeleted: false })
      .populate("userId", "fullName email phone")
      .populate("items.productId", "name image price")
      .populate("pickupSlot", "name startTime endTime");
  },

  // Get orders by user ID
  getByUserId: async (userId) => {
    return await Order.find({ userId, isDeleted: false })
      .populate("items.productId", "name image price")
      .populate("pickupSlot", "name startTime endTime")
      .sort({ createdAt: -1 });
  },

  // Create new order
  create: async (data) => {
    // ===== VALIDATE PICKUP DATE & SLOT =====
    if (!data.pickupDate || !data.slotId) {
      throw new Error("pickupDate and slotId are required");
    }

    // Validate time slot booking
    const validation = await timeSlotService.validateBooking(data.slotId, data.pickupDate);
    
    if (!validation.valid) {
      throw new Error(validation.message || "Time slot validation failed");
    }
    
    console.log(`✅ Booking validated: ${validation.slot.name} on ${data.pickupDate}`);
    
    // ===== VALIDATE MENU AVAILABILITY =====
    // Lấy menu cho ngày và món ăn tương ứng
    const menu = await DailyMenu.findOne({
      date: new Date(data.pickupDate),
      mealType: data.mealType,
      status: "published",
      isDeleted: false,
    }).populate("items.productId", "_id name");

    if (!menu) {
      throw new Error(
        `Không có menu cho ${data.mealType === 'breakfast' ? 'bữa sáng' : 'bữa trưa'} ngày ${new Date(data.pickupDate).toLocaleDateString('vi-VN')}. Vui lòng chọn ngày khác hoặc liên hệ quản trị viên.`
      );
    }

    console.log(`✅ Found menu: ${menu.items.length} items available`);

    // Kiểm tra từng sản phẩm trong order có trong menu không
    const menuProductIds = menu.items
      .filter(item => item.isAvailable)
      .map(item => item.productId._id.toString());

    for (const item of data.items) {
      // Validate product exists
      const product = await Product.findById(item.productId);
      if (!product) {
        throw new Error(`Sản phẩm ${item.productId} không tồn tại`);
      }

      // Validate product is in menu
      if (!menuProductIds.includes(item.productId.toString())) {
        throw new Error(
          `Món "${product.name}" không có trong menu ${data.mealType === 'breakfast' ? 'bữa sáng' : 'bữa trưa'} ngày ${new Date(data.pickupDate).toLocaleDateString('vi-VN')}. Vui lòng chọn món khác.`
        );
      }

      console.log(`✅ Product "${product.name}" is available in menu`);
    }
    
    // Generate unique order code
    const orderCode = "ORD" + Date.now() + Math.floor(Math.random() * 1000);
    
    // Calculate subtotal from items
    const subtotal = data.items.reduce((sum, item) => sum + item.subtotal, 0);
    
    let couponDiscount = 0;
    let couponCode = null;
    let pointsDiscount = 0;
    let pointsUsed = 0;
    let finalTotal = data.totalAmount || subtotal;
    
    // Apply coupon if provided
    if (data.couponCode) {
      try {
        const validation = await couponService.validate({
          code: data.couponCode,
          userId: data.userId,
          cartItems: data.items,
          cartTotal: subtotal,
        });
        
        if (validation.valid) {
          couponDiscount = validation.discount;
          couponCode = data.couponCode.toUpperCase();
          finalTotal = validation.finalTotal;
          
          // Apply coupon (update usage count)
          await couponService.apply(validation.coupon.id, data.userId);
          
          console.log(`✅ Coupon ${couponCode} applied: -${couponDiscount.toLocaleString('vi-VN')}đ`);
        } else {
          console.log(`⚠️ Coupon validation failed: ${validation.message}`);
          // Don't throw error, just ignore invalid coupon
        }
      } catch (error) {
        console.error(`❌ Error applying coupon: ${error.message}`);
        // Continue without coupon
      }
    }

    // Apply loyalty points if provided (1 point = 1000 VND)
    if (data.pointsToUse && data.pointsToUse > 0) {
      try {
        const user = await User.findById(data.userId);
        if (!user) {
          throw new Error("User not found");
        }

        const availablePoints = user.loyaltyPoints || 0;
        
        // Validate points
        if (data.pointsToUse > availablePoints) {
          throw new Error(`Không đủ điểm. Bạn có ${availablePoints} điểm, yêu cầu ${data.pointsToUse} điểm`);
        }

        // Calculate discount from points (1 point = 1 VND)
        pointsDiscount = data.pointsToUse;
        pointsUsed = data.pointsToUse;

        // Ensure total discount doesn't exceed order amount
        const totalDiscount = couponDiscount + pointsDiscount;
        if (totalDiscount > subtotal) {
          pointsDiscount = subtotal - couponDiscount;
          pointsUsed = pointsDiscount;
        }

        finalTotal = subtotal - couponDiscount - pointsDiscount;

        // ❌ KHÔNG TRỪ ĐIỂM NGAY! Chỉ lưu vào order, trừ khi thanh toán thành công
        // user.loyaltyPoints -= pointsUsed; // MOVED TO IPN WEBHOOK
        
        console.log(`💰 Points to use: ${pointsUsed} points = -${pointsDiscount.toLocaleString('vi-VN')}đ`);
        console.log(`⚠️ Points will be deducted AFTER successful payment`);
        
        // Add to points history (marked as pending)
        user.pointsHistory.push({
          type: 'pending_use', // Changed from 'use' to 'pending_use'
          points: -pointsUsed,
          orderId: null, // Will update after order is created
          description: `Sử dụng ${pointsUsed} điểm cho đơn hàng`,
          createdAt: new Date()
        });
        
        await user.save();

        console.log(`✅ Used ${pointsUsed} points for ${pointsDiscount.toLocaleString('vi-VN')}đ discount`);
      } catch (error) {
        console.error(`❌ Error applying points: ${error.message}`);
        throw error; // Points error should stop order creation
      }
    }
    
    const order = new Order({
      orderCode,
      userId: data.userId,
      items: data.items,
      subtotal,
      couponCode,
      couponDiscount,
      pointsUsed,
      pointsDiscount,
      totalAmount: finalTotal,
      paymentMethod: data.paymentMethod || "MoMo",
      pickupDate: new Date(data.pickupDate),
      pickupSlot: data.slotId,
      mealType: data.mealType,
      deliveryInfo: data.deliveryInfo,
      note: data.note,
      statusLog: [{
        status: "Pending",
        time: new Date(),
        note: "Đơn hàng đã được tạo"
      }]
    });

    await order.save();
    
    // Update orderId in points history if points were used
    if (pointsUsed > 0) {
      try {
        const user = await User.findById(data.userId);
        if (user && user.pointsHistory.length > 0) {
          const lastHistory = user.pointsHistory[user.pointsHistory.length - 1];
          if (!lastHistory.orderId && lastHistory.points === -pointsUsed) {
            lastHistory.orderId = order._id;
            lastHistory.description = `Sử dụng ${pointsUsed} điểm cho đơn hàng ${orderCode}`;
            await user.save();
          }
        }
      } catch (error) {
        console.log(`⚠️ Failed to update orderId in points history: ${error.message}`);
      }
    }
    
    const populatedOrder = await Order.findById(order._id)
      .populate("userId", "fullName email")
      .populate("items.productId", "name image price")
      .populate("pickupSlot", "name startTime endTime");
    
    // Gửi real-time notification cho admin/staff về đơn hàng mới
    try {
      const { getIO } = require("../../socket");
      const io = getIO();
      io.to("admin_room").emit("new_order", {
        order: populatedOrder.toJSON(),
        timestamp: new Date(),
        message: `Đơn hàng mới ${orderCode} từ ${populatedOrder.userId.fullName}`
      });
      console.log(`📡 Sent new_order notification to admin_room for ${orderCode}`);
    } catch (error) {
      console.log(`⚠️ Socket not available for new order notification: ${error.message}`);
    }
    
    return populatedOrder;
  },

  // Update order status
  updateStatus: async (id, status, note) => {
    const order = await Order.findOne({ _id: id, isDeleted: false });
    if (!order) return null;

    console.log(`📦 Updating order ${id} to status: ${status}`);
    console.log(`   Current deliveredAt: ${order.deliveredAt}`);
    console.log(`   Current orderStatus: ${order.orderStatus}`);

    const oldStatus = order.orderStatus;
    order.orderStatus = status;
    order.statusLog.push({
      status,
      time: new Date(),
      note: note || `Cập nhật trạng thái: ${status}`
    });

    // Send notification when order is confirmed
    if (status === "Confirmed" && oldStatus === "Pending") {
      await notificationService.createOrderNotification(
        order.userId,
        order.orderCode,
        "Confirmed"
      );
    }
    
    // Update readyAt timestamp when status changes to Ready
    if (status === "Ready") {
      order.readyAt = new Date();
    }

    // Nếu đơn hàng được giao thành công, cộng điểm tích lũy
    if (status === "Delivered") {
      if (!order.deliveredAt) {
        order.deliveredAt = new Date();
        
        // Cộng điểm tích lũy: 1000đ = 1 điểm
        const points = Math.floor(order.totalAmount / 1000);
        console.log(`💰 Adding ${points} points to user ${order.userId} (from ${order.totalAmount}đ)...`);
        
        const user = await User.findById(order.userId);
        if (user) {
          user.loyaltyPoints += points;
          
          // Add to points history
          user.pointsHistory.push({
            type: 'earn',
            points: points,
            orderId: order._id,
            description: `Nhận ${points} điểm từ đơn hàng ${order.orderCode}`,
            createdAt: new Date()
          });
          
          await user.save();
          
          console.log(`✅ Added ${points} loyalty points to user ${order.userId}`);
          console.log(`   User now has: ${user.loyaltyPoints} points`);
          
          // Gửi real-time update điểm tích lũy
          try {
            const { getIO } = require("../../socket");
            const io = getIO();
            io.to(`user_${order.userId}`).emit("points_updated", {
              points: user.loyaltyPoints,
              pointsAdded: points
            });
            console.log(`📡 Sent points update to user ${order.userId}`);
          } catch (error) {
            console.log(`⚠️ Socket not available for points update`);
          }
        }
      } else {
        console.log(`⚠️ Order already delivered at ${order.deliveredAt}, skipping points`);
      }
    }

    await order.save();
    
    return await Order.findById(order._id)
      .populate("userId", "fullName email")
      .populate("items.productId", "name image price")
      .populate("pickupSlot", "name startTime endTime");
  },

  // Update payment status
  updatePaymentStatus: async (id, paymentStatus, paidAt) => {
    const order = await Order.findOne({ _id: id, isDeleted: false });
    if (!order) return null;

    order.paymentStatus = paymentStatus;
    if (paymentStatus === "Paid" && paidAt) {
      order.paidAt = paidAt;
      
      // Gửi thông báo thanh toán thành công
      await notificationService.createPaymentNotification(
        order.userId,
        order.orderCode,
        order.totalAmount
      );
    }

    await order.save();
    
    return await Order.findById(order._id)
      .populate("userId", "fullName email")
      .populate("items.productId", "name image price")
      .populate("pickupSlot", "name startTime endTime");
  },

  // Soft delete order
  remove: async (id) => {
    return await Order.findByIdAndUpdate(id, { isDeleted: true }, { new: true });
  },
  
  // Quét QR code để giao hàng
  scanQRCode: async (orderCode) => {
    console.log(`🔍 Looking up order by QR code: ${orderCode}`);
    
    const order = await Order.findOne({ orderCode })
      .populate('pickupSlot', 'name startTime endTime');
    
    if (!order) {
      console.log(`❌ Order not found with QR code: ${orderCode}`);
      throw new Error("Order not found with this QR code");
    }
    
    console.log(`✅ Order found: ${order._id}`);
    console.log(`   Payment Status: ${order.paymentStatus}`);
    console.log(`   Order Status: ${order.orderStatus}`);
    
    if (order.paymentStatus !== "Paid") {
      console.log(`❌ Order not paid yet: ${orderCode}`);
      throw new Error("Chưa thanh toán. Vui lòng thanh toán trước khi nhận đồ");
    }
    
    if (order.orderStatus === "Delivered") {
      console.log(`❌ Order already delivered: ${orderCode}`);
      console.log(`   Delivered at: ${order.deliveredAt}`);
      throw new Error("Đơn hàng đã được nhận rồi");
    }
    
    // === VALIDATE KHUNG GIỜ NHẬN ĐỒ ===
    if (order.pickupSlot && order.pickupDate) {
      const now = new Date();
      const pickupDate = new Date(order.pickupDate);
      
      // Check xem hôm nay có phải ngày nhận không
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const orderPickupDay = new Date(pickupDate.getFullYear(), pickupDate.getMonth(), pickupDate.getDate());
      
      if (today.getTime() !== orderPickupDay.getTime()) {
        const dateStr = `${pickupDate.getDate()}/${pickupDate.getMonth() + 1}/${pickupDate.getFullYear()}`;
        throw new Error(`Chưa đến ngày nhận đồ. Vui lòng quay lại vào ${dateStr}`);
      }
      
      // Parse giờ bắt đầu và kết thúc
      const [startHour, startMin] = order.pickupSlot.startTime.split(':').map(Number);
      const [endHour, endMin] = order.pickupSlot.endTime.split(':').map(Number);
      
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();
      const currentTimeInMin = currentHour * 60 + currentMin;
      const startTimeInMin = startHour * 60 + startMin;
      const endTimeInMin = endHour * 60 + endMin;
      
      // Check nếu chưa đến giờ
      if (currentTimeInMin < startTimeInMin) {
        throw new Error(`Chưa đến giờ nhận đồ. Vui lòng quay lại sau ${order.pickupSlot.startTime}`);
      }
      
      // Check nếu quá giờ
      if (currentTimeInMin > endTimeInMin) {
        throw new Error(`Đã hết giờ nhận đồ (${order.pickupSlot.startTime} - ${order.pickupSlot.endTime}). Vui lòng liên hệ quầy hỗ trợ`);
      }
      
      console.log(`✅ Valid pickup time: ${currentHour}:${currentMin} is within ${order.pickupSlot.startTime} - ${order.pickupSlot.endTime}`);
    }
    
    console.log(`📦 Scanning QR for order ${orderCode}`);
    console.log(`   Order ID: ${order._id}, User: ${order.userId}`);
    
    // Cập nhật trạng thái thành Delivered
    order.orderStatus = "Delivered";
    order.deliveredAt = new Date();
    order.statusLog.push({
      status: "Delivered",
      time: new Date(),
      note: "Đơn hàng đã được giao (quét QR code)"
    });
    
    // Cộng điểm tích lũy: 1000đ = 1 điểm
    const points = Math.floor(order.totalAmount / 1000);
    console.log(`💰 Adding ${points} loyalty points to user ${order.userId} (from ${order.totalAmount}đ)...`);
    
    const userResult = await User.findById(order.userId);
    
    if (userResult) {
      userResult.loyaltyPoints += points;
      
      // Add to points history
      userResult.pointsHistory.push({
        type: 'earn',
        points: points,
        orderId: order._id,
        description: `Nhận ${points} điểm từ đơn hàng ${order.orderCode} (QR scan)`,
        createdAt: new Date()
      });
      
      await userResult.save();
      
      console.log(`✅ Successfully added ${points} points. User now has ${userResult.loyaltyPoints} total points`);
      
      // Gửi real-time update điểm tích lũy
      try {
        const { getIO } = require("../../socket");
        const io = getIO();
        io.to(`user_${order.userId}`).emit("points_updated", {
          points: userResult.loyaltyPoints,
          pointsAdded: points
        });
        console.log(`📡 Sent points update to user ${order.userId}`);
      } catch (error) {
        console.log(`⚠️ Socket not available for points update`);
      }
      
      // Gửi thông báo cộng điểm
      await notificationService.createLoyaltyNotification(
        order.userId,
        points,
        userResult.loyaltyPoints
      );
      
      // Gửi thông báo giao hàng thành công
      await notificationService.createOrderNotification(
        order.userId,
        order.orderCode,
        "Delivered"
      );
    } else {
      console.error(`❌ Failed to update user ${order.userId}`);
    }
    
    await order.save();
    
    return await Order.findById(order._id)
      .populate("userId", "fullName email phone")
      .populate("items.productId", "name image price")
      .populate("pickupSlot", "name startTime endTime");
  },

  // Tự động hủy các đơn hàng Pending quá 15 phút
  cancelExpiredOrders: async () => {
    try {
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
      
      console.log(`🔍 Checking for expired orders before ${fifteenMinutesAgo.toISOString()}`);
      
      // Tìm các đơn Pending quá 15 phút
      const expiredOrders = await Order.find({
        paymentStatus: "Pending",
        orderStatus: "Pending",
        createdAt: { $lt: fifteenMinutesAgo },
        isDeleted: false
      });
      
      console.log(`📋 Found ${expiredOrders.length} expired orders to cancel`);
      
      // Hủy từng đơn
      for (const order of expiredOrders) {
        order.orderStatus = "Cancelled";
        order.statusLog.push({
          status: "Cancelled",
          time: new Date(),
          note: "Tự động hủy - Chưa thanh toán sau 15 phút"
        });
        await order.save();
        
        // Gửi thông báo cho user
        await notificationService.create({
          userId: order.userId,
          title: "Đơn hàng đã bị hủy",
          message: `Đơn hàng ${order.orderCode} đã bị hủy do chưa thanh toán sau 15 phút.`,
          type: "order",
          relatedData: { orderId: order._id }
        });
        
        console.log(`🗑️ Cancelled order: ${order.orderCode}`);
      }
      
      console.log(`✅ Cancelled ${expiredOrders.length} expired orders`);
      return expiredOrders.length;
    } catch (error) {
      console.error("❌ Error cancelling expired orders:", error);
      return 0;
    }
  },
};

module.exports = orderService;
