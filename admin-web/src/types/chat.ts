export interface User {
  _id?: string;
  id?: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  role?: string;
}

export interface Participant {
  userId: string | User;
  role: 'user' | 'admin';
  joinedAt: string;
}

export interface LastMessage {
  message: string;
  senderId: string | User;
  timestamp: string;
}

export interface Conversation {
  _id?: string;
  id?: string;
  userId: string | User;
  participants: Participant[];
  lastMessage?: LastMessage;
  unreadCount?: Record<string, number>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  _id?: string;
  id?: string;
  conversationId: string;
  senderId: string | User;
  senderRole: 'user' | 'admin';
  message: string;
  messageType: 'text' | 'image';
  status: 'sent' | 'delivered' | 'seen';
  isRead: boolean;
  deliveredAt?: string;
  seenAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationListResponse {
  conversations: Conversation[];
  total: number;
  page: number;
  totalPages: number;
}

export interface MessagesResponse {
  messages: Message[];
  total: number;
  page: number;
  totalPages: number;
}
