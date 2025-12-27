const express = require("express");
const router = express.Router();
const chatController = require("../../controllers/chats/chatController");

// User routes
router.get("/my-conversation", chatController.getMyConversation);

// Admin routes
router.get("/conversations", chatController.getAllConversations);
router.get("/conversations/:conversationId", chatController.getConversation);

// Message routes
router.get("/conversations/:conversationId/messages", chatController.getMessages);
router.post("/conversations/:conversationId/messages", chatController.sendMessage);
router.post("/conversations/:conversationId/mark-read", chatController.markAsRead);

module.exports = router;
