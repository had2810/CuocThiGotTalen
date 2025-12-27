import api from '@/lib/api';
import type { ApiResponse } from '@/types';
import type { Conversation, ConversationListResponse, Message, MessagesResponse } from '@/types/chat';

export const chatService = {
  // Get all conversations (admin)
  async getAllConversations(page: number = 1, limit: number = 20): Promise<ConversationListResponse> {
    try {
      const { data } = await api.get<ApiResponse<ConversationListResponse>>('/chat/conversations', {
        params: { page, limit },
      });
      return data.data;
    } catch (error) {
      console.error('Error in getAllConversations:', error);
      // Return empty result on error
      return { conversations: [], total: 0, page: 1, totalPages: 0 };
    }
  },

  // Get conversation by ID
  async getConversation(conversationId: string): Promise<Conversation> {
    const { data } = await api.get<ApiResponse<Conversation>>(`/chat/conversations/${conversationId}`);
    return data.data;
  },

  // Get messages of a conversation
  async getMessages(conversationId: string, page: number = 1, limit: number = 50): Promise<MessagesResponse> {
    try {
      const { data } = await api.get<ApiResponse<MessagesResponse>>(
        `/chat/conversations/${conversationId}/messages`,
        { params: { page, limit } }
      );
      return data.data;
    } catch (error) {
      console.error('Error in getMessages:', error);
      return { messages: [], total: 0, page: 1, totalPages: 0 };
    }
  },

  // Send message
  async sendMessage(
    conversationId: string,
    message: string,
    messageType: 'text' | 'image' = 'text'
  ): Promise<Message> {
    const userId = localStorage.getItem('userId');
    const { data } = await api.post<ApiResponse<Message>>(
      `/chat/conversations/${conversationId}/messages`,
      { message, messageType, senderRole: 'admin', userId }
    );
    return data.data;
  },

  // Mark messages as read
  async markAsRead(conversationId: string): Promise<void> {
    const userId = localStorage.getItem('userId');
    await api.post(`/chat/conversations/${conversationId}/mark-read`, { userId });
  },
};
