import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:socket_io_client/socket_io_client.dart' as IO;
import 'api_config.dart';

class ChatService {
  static IO.Socket? _socket;
  
  // Khởi tạo Socket.IO connection
  static IO.Socket initSocket() {
    if (_socket != null && _socket!.connected) {
      return _socket!;
    }

    print('🔌 Connecting to socket: ${ApiConfig.socketUrl}');
    
    _socket = IO.io(
      ApiConfig.socketUrl,
      IO.OptionBuilder()
          .setTransports(['websocket']) // Chỉ dùng websocket
          .enableAutoConnect()
          .enableReconnection()
          .setReconnectionAttempts(999)
          .setReconnectionDelay(2000)
          .build(),
    );

    _socket!.connect();
    
    _socket!.onConnect((_) {
      print('✅ Socket connected to ${ApiConfig.socketUrl}');
    });

    _socket!.onConnectError((error) {
      print('❌ Socket connect error: $error');
    });

    _socket!.onConnectTimeout((data) {
      print('❌ Socket connect timeout: $data');
    });

    _socket!.onDisconnect((_) {
      print('❌ Socket disconnected');
    });

    _socket!.onError((error) {
      print('❌ Socket error: $error');
    });

    _socket!.on('connect_error', (error) {
      print('❌ Socket connection failed: $error');
    });

    return _socket!;
  }

  // Disconnect socket
  static void disconnect() {
    _socket?.disconnect();
    _socket = null;
  }

  // Get current socket
  static IO.Socket? getSocket() {
    return _socket;
  }

  // ===== HTTP APIs =====

  // Lấy conversation của user
  static Future<Map<String, dynamic>?> getMyConversation(String userId) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/chat/my-conversation?userId=$userId');
      
      final response = await http.get(url, headers: ApiConfig.headers);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true) {
          return data['data'];
        }
      }
      return null;
    } catch (e) {
      print('Error getting conversation: $e');
      return null;
    }
  }

  // Lấy danh sách conversations (admin)
  static Future<List<dynamic>> getAllConversations({int page = 1, int limit = 20}) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/chat/conversations?page=$page&limit=$limit');
      
      final response = await http.get(url, headers: ApiConfig.headers);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true) {
          return data['data']['conversations'] ?? [];
        }
      }
      return [];
    } catch (e) {
      print('Error getting conversations: $e');
      return [];
    }
  }

  // Lấy messages
  static Future<Map<String, dynamic>?> getMessages(
    String conversationId, {
    int page = 1,
    int limit = 50,
  }) async {
    try {
      final url = Uri.parse(
        '${ApiConfig.baseUrl}/chat/conversations/$conversationId/messages?page=$page&limit=$limit',
      );
      
      final response = await http.get(url, headers: ApiConfig.headers);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true) {
          return data['data'];
        }
      }
      return null;
    } catch (e) {
      print('Error getting messages: $e');
      return null;
    }
  }

  // Gửi tin nhắn (HTTP - backup nếu socket fail)
  static Future<bool> sendMessageHTTP({
    required String conversationId,
    required String userId,
    required String message,
    required String senderRole,
    String messageType = 'text',
  }) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/chat/conversations/$conversationId/messages');
      
      final response = await http.post(
        url,
        headers: ApiConfig.headers,
        body: jsonEncode({
          'userId': userId,
          'message': message,
          'senderRole': senderRole,
          'messageType': messageType,
        }),
      );

      return response.statusCode == 201;
    } catch (e) {
      print('Error sending message: $e');
      return false;
    }
  }

  // Đánh dấu đã đọc
  static Future<void> markAsRead(String conversationId, String userId) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/chat/conversations/$conversationId/mark-read');
      
      await http.post(
        url,
        headers: ApiConfig.headers,
        body: jsonEncode({'userId': userId}),
      );
    } catch (e) {
      print('Error marking as read: $e');
    }
  }
}
