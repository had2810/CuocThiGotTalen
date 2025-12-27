import 'dart:async';
import 'package:flutter/material.dart';
import 'package:socket_io_client/socket_io_client.dart' as IO;
import '../services/chat_service.dart';

class ChatProvider extends ChangeNotifier {
  IO.Socket? _socket;
  String? _conversationId;
  List<Map<String, dynamic>> _messages = [];
  bool _isTyping = false;
  bool _isConnected = false;
  Timer? _pollingTimer;
  int _unreadCount = 0; // Số tin nhắn chưa đọc

  // Getters
  bool get isConnected => _isConnected;
  String? get conversationId => _conversationId;
  List<Map<String, dynamic>> get messages => _messages;
  bool get isTyping => _isTyping;
  int get unreadCount => _unreadCount;

  // Khởi tạo socket và join conversation
  Future<void> initChat(String userId) async {
    try {
      // Lấy conversation
      final conversation = await ChatService.getMyConversation(userId);
      if (conversation != null) {
        _conversationId = conversation['id'];
        
        // Thử init socket
        try {
          _socket = ChatService.initSocket();
          _setupSocketListeners();
          
          // Join conversation
          _socket!.emit('join_conversation', {
            'userId': userId,
            'conversationId': _conversationId,
          });
        } catch (socketError) {
          print('⚠️ Socket init failed, using polling mode: $socketError');
        }

        // Load messages lần đầu
        await loadMessages();
        
        // Bắt đầu polling nếu socket fail (fallback mode)
        _startPolling();
      }
    } catch (e) {
      print('Error init chat: $e');
    }
  }
  
  // Polling mode - TẮT để tránh lag, chỉ dùng socket
  void _startPolling() {
    // DISABLED - Không dùng polling nữa, chỉ rely vào socket
    // Nếu socket fail thì user phải refresh thủ công
    print('⚠️ Polling mode DISABLED - socket only');
  }

  void _setupSocketListeners() {
    if (_socket == null) return;
    
    // XÓA listeners cũ để tránh duplicate
    _socket!.off('connect');
    _socket!.off('disconnect');
    _socket!.off('conversation_joined');
    _socket!.off('new_message');
    _socket!.off('user_typing');
    
    // ADD listeners mới
    _socket!.on('connect', (_) {
      print('✅ Chat socket connected');
      _isConnected = true;
      notifyListeners();
    });

    _socket!.on('disconnect', (_) {
      print('❌ Chat socket disconnected');
      _isConnected = false;
      notifyListeners();
    });

    _socket!.on('conversation_joined', (data) {
      print('✅ Joined conversation: ${data['conversationId']}');
    });

    _socket!.on('new_message', (data) {
      print('📨 New message received: $data');
      
      // Kiểm tra nếu message chưa có trong list thì mới add
      final messageId = data['_id'] ?? data['id'];
      final exists = _messages.any((m) => (m['_id'] ?? m['id']) == messageId);
      
      if (!exists) {
        _messages.add(data);
        
        // Nếu tin nhắn từ admin và user chưa đọc, tăng unread count
        if (data['senderRole'] == 'admin' && data['isRead'] != true) {
          _unreadCount++;
        }
        
        notifyListeners();
      }
    });

    _socket!.on('user_typing', (data) {
      _isTyping = data['isTyping'] ?? false;
      notifyListeners();
    });
  }

  // Load messages
  Future<void> loadMessages({bool silent = false}) async {
    if (_conversationId == null) return;

    try {
      final data = await ChatService.getMessages(_conversationId!);
      if (data != null) {
        final newMessages = List<Map<String, dynamic>>.from(data['messages'] ?? []);
        
        // Chỉ update nếu có thay đổi
        if (!silent || newMessages.length != _messages.length) {
          _messages = newMessages;
          
          // Tính unread count từ tin nhắn admin chưa đọc
          _calculateUnreadCount();
          
          notifyListeners();
        }
      }
    } catch (e) {
      if (!silent) {
        print('Error loading messages: $e');
      }
    }
  }
  
  // Tính số tin nhắn chưa đọc từ admin
  void _calculateUnreadCount() {
    _unreadCount = _messages.where((msg) => 
      msg['senderRole'] == 'admin' && msg['isRead'] != true
    ).length;
  }
  
  // Clear unread count (khi user mở chat)
  void clearUnreadCount(String userId) {
    _unreadCount = 0;
    markAsRead(userId);
    notifyListeners();
  }

  // Gửi tin nhắn
  Future<void> sendMessage(String userId, String message, String senderRole) async {
    if (_conversationId == null || message.trim().isEmpty) return;

    try {
      // Gửi qua socket
      _socket?.emit('send_message', {
        'conversationId': _conversationId,
        'userId': userId,
        'message': message.trim(),
        'senderRole': senderRole,
        'messageType': 'text',
      });

      // Backup: gửi qua HTTP nếu socket fail
      if (_socket == null || !_isConnected) {
        await ChatService.sendMessageHTTP(
          conversationId: _conversationId!,
          userId: userId,
          message: message.trim(),
          senderRole: senderRole,
        );
        await loadMessages(); // Reload messages
      }
    } catch (e) {
      print('Error sending message: $e');
    }
  }

  // Set typing indicator
  void setTyping(bool isTyping) {
    _socket?.emit('typing', {
      'conversationId': _conversationId,
      'isTyping': isTyping,
    });
  }

  // Mark as read
  void markAsRead(String userId) {
    if (_conversationId == null) return;
    
    _socket?.emit('mark_as_read', {
      'conversationId': _conversationId,
      'userId': userId,
    });
  }

  // Disconnect
  void disconnect() {
    _pollingTimer?.cancel();
    
    // Xóa listeners trước khi disconnect
    if (_socket != null) {
      _socket!.off('connect');
      _socket!.off('disconnect');
      _socket!.off('conversation_joined');
      _socket!.off('new_message');
      _socket!.off('user_typing');
    }
    
    ChatService.disconnect();
    _socket = null;
    _isConnected = false;
    _messages.clear();
    notifyListeners();
  }

  @override
  void dispose() {
    _pollingTimer?.cancel();
    disconnect();
    super.dispose();
  }
}
