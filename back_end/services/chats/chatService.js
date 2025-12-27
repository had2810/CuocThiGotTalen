const Message = require("../../schemas/chats/message.model");
const Conversation = require("../../schemas/chats/conversation.model");

const chatService = {
  // Lấy hoặc tạo conversation cho user
  async getOrCreateConversation(userId) {
    let conversation = await Conversation.findOne({ userId })
      .populate("userId", "fullName email avatarUrl")
      .populate("participants.userId", "fullName email avatarUrl role");

    if (!conversation) {
      conversation = await Conversation.create({
        userId,
        participants: [{ userId, role: "user" }],
      });
      conversation = await Conversation.findById(conversation._id)
        .populate("userId", "fullName email avatarUrl")
        .populate("participants.userId", "fullName email avatarUrl role");
    }

    return conversation;
  },

  // Thêm admin vào conversation
  async addAdminToConversation(conversationId, adminId) {
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) {
      throw new Error("Conversation not found");
    }

    // Kiểm tra admin đã join chưa
    const existingParticipant = conversation.participants.find(
      p => p.userId.toString() === adminId.toString()
    );

    if (!existingParticipant) {
      conversation.participants.push({
        userId: adminId,
        role: "admin",
      });
      await conversation.save();
    }

    return conversation;
  },

  // Gửi tin nhắn
  async sendMessage(conversationId, senderId, senderRole, message, messageType = "text") {
    const newMessage = await Message.create({
      conversationId,
      senderId,
      senderRole,
      message,
      messageType,
    });

    // Lấy conversation để cập nhật unreadCount
    const conversation = await Conversation.findById(conversationId).populate("participants.userId");
    
    if (conversation) {
      const unreadCount = conversation.unreadCount || new Map();
      
      // Nếu sender là user, tăng unreadCount cho TẤT CẢ admins (kể cả chưa join)
      if (senderRole === "user") {
        // Tìm tất cả admin users
        const User = require("../../schemas/accounts/user.model");
        const Role = require("../../schemas/accounts/permissions.model");
        
        const adminRole = await Role.findOne({ roleName: "Admin" });
        if (adminRole) {
          const admins = await User.find({ role: adminRole._id }).select("_id");
          
          // Tăng unreadCount cho tất cả admins
          admins.forEach(admin => {
            const adminId = admin._id.toString();
            const currentCount = unreadCount.get(adminId) || 0;
            unreadCount.set(adminId, currentCount + 1);
          });
        }
      } else {
        // Nếu sender là admin, chỉ tăng unreadCount cho user
        const userId = conversation.userId.toString();
        const currentCount = unreadCount.get(userId) || 0;
        unreadCount.set(userId, currentCount + 1);
      }
      
      // Cập nhật lastMessage và unreadCount
      conversation.lastMessage = {
        message,
        senderId,
        timestamp: new Date(),
      };
      conversation.unreadCount = unreadCount;
      
      await conversation.save();
    }

    // Populate sender info
    await newMessage.populate("senderId", "fullName email avatarUrl role");

    return newMessage;
  },

  // Lấy messages của conversation
  async getMessages(conversationId, page = 1, limit = 50) {
    const skip = (page - 1) * limit;

    const messages = await Message.find({ conversationId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("senderId", "fullName email avatarUrl role");

    const total = await Message.countDocuments({ conversationId });

    return {
      messages: messages.reverse(), // Đảo ngược để hiển thị từ cũ đến mới
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  },

  // Đánh dấu tin nhắn đã đọc
  async markAsRead(conversationId, userId) {
    await Message.updateMany(
      {
        conversationId,
        senderId: { $ne: userId },
        isRead: false,
      },
      {
        $set: { isRead: true },
        $push: {
          readBy: {
            userId,
            readAt: new Date(),
          },
        },
      }
    );
    
    // Reset unreadCount về 0 cho user này
    const conversation = await Conversation.findById(conversationId);
    if (conversation && conversation.unreadCount) {
      conversation.unreadCount.set(userId.toString(), 0);
      await conversation.save();
    }
  },

  // Lấy danh sách conversations (cho admin)
  async getAllConversations(page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const conversations = await Conversation.find({ isActive: true })
      .sort({ "lastMessage.timestamp": -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("userId", "fullName email avatarUrl")
      .populate("participants.userId", "fullName email avatarUrl role");

    const total = await Conversation.countDocuments({ isActive: true });

    return {
      conversations,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  },

  // Lấy conversation theo ID
  async getConversationById(conversationId) {
    return await Conversation.findById(conversationId)
      .populate("userId", "fullName email avatarUrl")
      .populate("participants.userId", "fullName email avatarUrl role");
  },
};

module.exports = chatService;
