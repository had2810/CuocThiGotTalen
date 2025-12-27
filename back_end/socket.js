const { Server } = require("socket.io");
const chatService = require("./services/chats/chatService");

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("🔌 New client connected:", socket.id);
    console.log("   Transport:", socket.conn.transport.name);

    // User join vào room cá nhân để nhận real-time updates
    socket.on("join_user_room", (data) => {
      const { userId } = data;
      console.log(`📥 Received join_user_room event for userId: ${userId}`);
      if (userId) {
        socket.join(`user_${userId}`);
        socket.userId = userId;
        console.log(`✅ User ${userId} joined personal room user_${userId}`);
        console.log(`   Current rooms:`, Array.from(socket.rooms));
        
        // Confirm join thành công
        socket.emit('room_joined', { 
          userId, 
          room: `user_${userId}`,
          message: 'Successfully joined personal room' 
        });
      } else {
        console.log(`⚠️ join_user_room called but userId is missing:`, data);
      }
    });

    // Admin/Staff join vào admin room để nhận notification đơn hàng mới
    socket.on("join_admin_room", (data) => {
      const { userId, role } = data;
      console.log(`📥 Admin/Staff join request from userId: ${userId}, role: ${role}`);
      
      if (userId && (role === 'admin' || role === 'staff')) {
        socket.join("admin_room");
        socket.userId = userId;
        socket.role = role;
        console.log(`✅ Admin/Staff ${userId} joined admin_room`);
        console.log(`   Current rooms:`, Array.from(socket.rooms));
        
        socket.emit('admin_room_joined', { 
          userId,
          role,
          room: 'admin_room',
          message: 'Successfully joined admin room' 
        });
      } else {
        console.log(`⚠️ join_admin_room denied - invalid role or missing userId`);
        socket.emit('error', { message: 'Access denied - admin/staff only' });
      }
    });

    // Kitchen staff join vào kitchen room để nhận real-time order updates
    socket.on("join_kitchen_room", (data) => {
      const { userId, role } = data;
      console.log(`📥 Kitchen join request from userId: ${userId}, role: ${role}`);
      
      if (userId && (role === 'admin' || role === 'staff' || role === 'kitchen')) {
        socket.join("kitchen_room");
        socket.userId = userId;
        socket.role = role;
        console.log(`✅ Kitchen staff ${userId} joined kitchen_room`);
        console.log(`   Current rooms:`, Array.from(socket.rooms));
        
        socket.emit('kitchen_room_joined', { 
          userId,
          role,
          room: 'kitchen_room',
          message: 'Successfully joined kitchen room' 
        });
      } else {
        console.log(`⚠️ join_kitchen_room denied - invalid role or missing userId`);
        socket.emit('error', { message: 'Access denied - kitchen staff only' });
      }
    });

    // User join vào conversation của họ
    socket.on("join_conversation", async (data) => {
      const { userId, conversationId } = data;
      
      try {
        let conversation;
        
        if (conversationId) {
          conversation = await chatService.getConversationById(conversationId);
        } else if (userId) {
          conversation = await chatService.getOrCreateConversation(userId);
        }

        if (conversation) {
          socket.join(conversation._id.toString());
          socket.conversationId = conversation._id.toString();
          socket.userId = userId;
          
          console.log(`✅ User ${userId} joined conversation ${conversation._id}`);
          
          socket.emit("conversation_joined", {
            conversationId: conversation._id,
            conversation: conversation.toJSON(),
          });

          // Thông báo cho các admin khác rằng user đã online
          socket.to(conversation._id.toString()).emit("user_online", {
            userId,
            conversationId: conversation._id,
          });
        }
      } catch (error) {
        console.error("Error joining conversation:", error);
        socket.emit("error", { message: error.message });
      }
    });

    // Gửi tin nhắn
    socket.on("send_message", async (data) => {
      const { conversationId, userId, message, senderRole, messageType = "text" } = data;
      
      try {
        // Nếu là admin, thêm admin vào conversation
        if (senderRole === "admin") {
          await chatService.addAdminToConversation(conversationId, userId);
          socket.join(conversationId); // Admin join vào room
        }

        const newMessage = await chatService.sendMessage(
          conversationId,
          userId,
          senderRole,
          message,
          messageType
        );

        // Gửi tin nhắn cho tất cả người trong conversation
        io.to(conversationId).emit("new_message", newMessage.toJSON());
        
        console.log(`📨 Message sent in conversation ${conversationId}`);
        
        // Nếu admin gửi tin nhắn cho user, gửi notification
        if (senderRole === "admin") {
          const conversation = await chatService.getConversationById(conversationId);
          if (conversation && conversation.userId) {
            const notificationService = require("./services/notifications/notificationService");
            
            // Tạo thông báo
            await notificationService.create({
              userId: conversation.userId,
              title: "Tin nhắn mới từ Admin",
              message: message.length > 50 ? message.substring(0, 50) + "..." : message,
              type: "chat",
              relatedData: { conversationId }
            });
            
            console.log(`📬 Chat notification sent to user ${conversation.userId}`);
          }
        }
        
        // Cập nhật trạng thái "delivered" cho người nhận đang online
        setTimeout(() => {
          io.to(conversationId).emit("message_delivered", {
            messageId: newMessage._id,
            conversationId
          });
        }, 100);
        
      } catch (error) {
        console.error("Error sending message:", error);
        socket.emit("error", { message: error.message });
      }
    });

    // Đánh dấu đang typing
    socket.on("typing", (data) => {
      const { conversationId, userId, isTyping } = data;
      socket.to(conversationId).emit("user_typing", {
        userId,
        isTyping,
      });
    });

    // Đánh dấu đã đọc
    socket.on("mark_as_read", async (data) => {
      const { conversationId, userId } = data;
      
      try {
        await chatService.markAsRead(conversationId, userId);
        
        socket.to(conversationId).emit("messages_read", {
          conversationId,
          userId,
        });
      } catch (error) {
        console.error("Error marking as read:", error);
      }
    });
    
    // Đánh dấu tin nhắn đã xem (seen)
    socket.on("mark_message_seen", async (data) => {
      const { messageId, conversationId } = data;
      
      try {
        const Message = require("./schemas/chats/message.model");
        await Message.findByIdAndUpdate(messageId, {
          status: "seen",
          seenAt: new Date(),
          isRead: true
        });
        
        socket.to(conversationId).emit("message_seen", {
          messageId,
          conversationId,
          seenAt: new Date()
        });
        
        console.log(`👁️ Message ${messageId} marked as seen`);
      } catch (error) {
        console.error("Error marking message as seen:", error);
      }
    });
    
    // Đánh dấu tin nhắn đã nhận (delivered)
    socket.on("mark_message_delivered", async (data) => {
      const { messageId, conversationId } = data;
      
      try {
        const Message = require("./schemas/chats/message.model");
        await Message.findByIdAndUpdate(messageId, {
          status: "delivered",
          deliveredAt: new Date()
        });
        
        socket.to(conversationId).emit("message_status_updated", {
          messageId,
          conversationId,
          status: "delivered",
          deliveredAt: new Date()
        });
        
        console.log(`✓ Message ${messageId} marked as delivered`);
      } catch (error) {
        console.error("Error marking message as delivered:", error);
      }
    });

    // Disconnect
    socket.on("disconnect", () => {
      console.log("🔌 Client disconnected:", socket.id);
      
      if (socket.conversationId && socket.userId) {
        socket.to(socket.conversationId).emit("user_offline", {
          userId: socket.userId,
          conversationId: socket.conversationId,
        });
      }
    });
  });

  return io;
}

function getIO() {
  if (!io) {
    throw new Error("Socket.io not initialized!");
  }
  return io;
}

module.exports = {
  initSocket,
  getIO,
};
