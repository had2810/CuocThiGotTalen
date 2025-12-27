import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, Search, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { chatService } from '@/services/chatService';
import type { Conversation, User } from '@/types/chat';
import { formatDate } from '@/lib/utils';

export default function ChatsPage() {
  const queryClient = useQueryClient();
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [search, setSearch] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch conversations
  const { data: conversationsData } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => chatService.getAllConversations(),
    refetchInterval: 5000, // Refresh every 5 seconds
    retry: 1,
  });

  // Fetch messages for selected conversation
  const { data: messagesData } = useQuery({
    queryKey: ['messages', selectedConversation?.id || selectedConversation?._id],
    queryFn: () =>
      chatService.getMessages(selectedConversation?.id || selectedConversation?._id || ''),
    enabled: !!selectedConversation,
    refetchInterval: 3000, // Refresh every 3 seconds
    retry: 1,
  });

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: (message: string) =>
      chatService.sendMessage(
        selectedConversation?.id || selectedConversation?._id || '',
        message
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      handleMarkAsRead(); // Mark as read after sending
      setMessageInput('');
    },
    onError: () => {
      toast.error('Gửi tin nhắn thất bại');
    },
  });

  // Mark as read when scrolling to bottom or sending message
  const handleMarkAsRead = () => {
    if (selectedConversation) {
      chatService.markAsRead(selectedConversation.id || selectedConversation._id || '');
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    }
  };

  // Auto scroll to bottom and mark as read
  useEffect(() => {
    if (messagesData && messagesData.messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      // Mark as read after scrolling
      setTimeout(handleMarkAsRead, 500);
    }
  }, [messagesData]);

  const conversations = (conversationsData as any)?.conversations || [];
  const messages = (messagesData as any)?.messages || [];

  const filteredConversations = conversations.filter((conv: Conversation) => {
    const user = typeof conv.userId === 'object' ? conv.userId : null;
    return (
      user?.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      user?.email?.toLowerCase().includes(search.toLowerCase())
    );
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !selectedConversation) return;
    sendMutation.mutate(messageInput);
  };

  const getUserInfo = (userId: string | User): User | null => {
    return typeof userId === 'object' ? userId : null;
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex gap-4">
      {/* Conversations List */}
      <div className="w-80 bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Tin nhắn</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm kiếm..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="text-center py-12 text-gray-500 text-sm">
              Chưa có cuộc trò chuyện nào
            </div>
          ) : (
            filteredConversations.map((conv: Conversation) => {
              const user = getUserInfo(conv.userId);
              const isSelected =
                (selectedConversation?.id || selectedConversation?._id) ===
                (conv.id || conv._id);
              
              // Get unread count for current admin
              const adminId = localStorage.getItem('userId');
              const unreadCount = conv.unreadCount && adminId ? conv.unreadCount[adminId] || 0 : 0;

              return (
                <button
                  key={conv.id || conv._id}
                  onClick={() => setSelectedConversation(conv)}
                  className={`w-full p-4 border-b hover:bg-gray-50 transition text-left ${
                    isSelected ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 relative">
                      {user?.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.fullName}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <UserIcon className="w-5 h-5 text-blue-600" />
                      )}
                      {unreadCount > 0 && (
                        <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className={`font-medium text-sm truncate ${unreadCount > 0 ? 'text-gray-900 font-semibold' : 'text-gray-900'}`}>
                          {user?.fullName || 'User'}
                        </h3>
                        {conv.lastMessage?.timestamp && (
                          <span className="text-xs text-gray-500">
                            {new Date(conv.lastMessage.timestamp).toLocaleTimeString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                      {conv.lastMessage && (
                        <p className={`text-sm truncate ${unreadCount > 0 ? 'text-gray-900 font-medium' : 'text-gray-600'}`}>
                          {conv.lastMessage.message}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Window */}
      <div className="flex-1 bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col">
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                {getUserInfo(selectedConversation.userId)?.avatarUrl ? (
                  <img
                    src={getUserInfo(selectedConversation.userId)!.avatarUrl!}
                    alt={getUserInfo(selectedConversation.userId)!.fullName}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-5 h-5 text-blue-600" />
                )}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">
                  {getUserInfo(selectedConversation.userId)?.fullName || 'User'}
                </h3>
                <p className="text-sm text-gray-500">
                  {getUserInfo(selectedConversation.userId)?.email}
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg: any) => {
                const isAdmin = msg.senderRole === 'admin' || msg.senderId?.role?.role === 'admin';

                return (
                  <div
                    key={msg.id || msg._id}
                    className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[70%] ${isAdmin ? 'items-end' : 'items-start'} flex flex-col`}>
                      <div
                        className={`px-4 py-2 rounded-2xl ${
                          isAdmin
                            ? 'bg-blue-600 text-white rounded-br-none'
                            : 'bg-gray-100 text-gray-900 rounded-bl-none'
                        }`}
                      >
                          {/* Nếu là URL ảnh Cloudinary thì hiển thị ảnh, ngược lại hiển thị text */}
                          {typeof msg.message === 'string' &&
                            /^https:\/\/res\.cloudinary\.com\/.+\.(jpg|jpeg|png|gif|webp)$/i.test(msg.message.trim()) ? (
                              <img
                                src={msg.message.trim()}
                                alt="chat-img"
                                className="max-w-full h-auto rounded-lg border border-gray-200"
                                style={{ maxHeight: 240 }}
                              />
                            ) : (
                              <p className="text-sm break-words">{msg.message}</p>
                            )}
                      </div>
                      <span className="text-xs text-gray-500 mt-1 px-1">
                        {formatDate(msg.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSendMessage} className="p-4 border-t">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Nhập tin nhắn..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
                <button
                  type="submit"
                  disabled={!messageInput.trim() || sendMutation.isPending}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            Chọn một cuộc trò chuyện để bắt đầu
          </div>
        )}
      </div>
    </div>
  );
}
