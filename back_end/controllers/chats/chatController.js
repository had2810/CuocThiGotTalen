const chatService = require("../../services/chats/chatService");
const { Response } = require("../../utils/responseHandler");
const { getIO } = require("../../socket");

const chatController = {
  // Lấy hoặc tạo conversation cho user hiện tại
  getMyConversation: async (req, res) => {
    try {
      const userId = req.user?.id || req.query.userId;
      
      if (!userId) {
        return Response(res, 400, false, { message: "userId is required" });
      }

      const conversation = await chatService.getOrCreateConversation(userId);
      return Response(res, 200, true, conversation);
    } catch (error) {
      console.error("Error getting conversation:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Lấy danh sách conversations (admin)
  getAllConversations: async (req, res) => {
    try {
      const { page = 1, limit = 20 } = req.query;
      
      const data = await chatService.getAllConversations(
        parseInt(page),
        parseInt(limit)
      );
      
      return Response(res, 200, true, data);
    } catch (error) {
      console.error("Error getting conversations:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Lấy conversation theo ID
  getConversation: async (req, res) => {
    try {
      const { conversationId } = req.params;
      
      const conversation = await chatService.getConversationById(conversationId);
      
      if (!conversation) {
        return Response(res, 404, false, { message: "Conversation not found" });
      }
      
      return Response(res, 200, true, conversation);
    } catch (error) {
      console.error("Error getting conversation:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Lấy messages của conversation
  getMessages: async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { page = 1, limit = 50 } = req.query;
      
      const data = await chatService.getMessages(
        conversationId,
        parseInt(page),
        parseInt(limit)
      );
      
      return Response(res, 200, true, data);
    } catch (error) {
      console.error("Error getting messages:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Gửi tin nhắn
  sendMessage: async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { message, messageType = "text" } = req.body;
      const userId = req.user?.id || req.body.userId;
      const senderRole = req.user?.role || req.body.senderRole || "user";
      
      if (!userId || !message) {
        return Response(res, 400, false, { message: "userId and message are required" });
      }

      // Nếu là admin, thêm admin vào conversation
      if (senderRole === "admin") {
        await chatService.addAdminToConversation(conversationId, userId);
      }

      const newMessage = await chatService.sendMessage(
        conversationId,
        userId,
        senderRole,
        message,
        messageType
      );
      
      // Emit Socket.IO event để client nhận realtime
      try {
        const io = getIO();
        io.to(conversationId).emit("new_message", newMessage.toJSON());
        console.log(`📨 Socket.IO emitted new_message to conversation ${conversationId}`);
      } catch (socketError) {
        console.error("Socket.IO emit error:", socketError);
        // Không block response nếu socket fail
      }
      
      return Response(res, 201, true, newMessage);
    } catch (error) {
      console.error("Error sending message:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },

  // Đánh dấu đã đọc
  markAsRead: async (req, res) => {
    try {
      const { conversationId } = req.params;
      const userId = req.user?.id || req.body.userId;
      
      if (!userId) {
        return Response(res, 400, false, { message: "userId is required" });
      }

      await chatService.markAsRead(conversationId, userId);
      
      return Response(res, 200, true, { message: "Marked as read" });
    } catch (error) {
      console.error("Error marking as read:", error);
      return Response(res, 500, false, { message: error.message });
    }
  },
};

module.exports = chatController;
