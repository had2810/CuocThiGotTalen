import 'package:socket_io_client/socket_io_client.dart' as IO;
import 'api_config.dart';
import 'storage_service.dart';

class SocketService {
  static IO.Socket? _socket;
  static String? _currentUserId;

  // Khởi tạo socket connection
  static Future<IO.Socket?> initSocket() async {
    if (_socket != null && _socket!.connected) {
      print('✅ Socket already connected, reusing connection');
      return _socket;
    }

    try {
      // Lấy userId từ storage
      final userData = await StorageService().getUser();
      if (userData == null || userData['_id'] == null) {
        print('⚠️ No user data found, cannot init socket');
        return null;
      }

      _currentUserId = userData['_id'];
      
      print('🔌 Connecting to socket: ${ApiConfig.socketUrl}');
      print('👤 User ID: $_currentUserId');
      
      _socket = IO.io(
        ApiConfig.socketUrl,
        IO.OptionBuilder()
            .setTransports(['websocket', 'polling']) // Thêm polling fallback cho ngrok
            .enableAutoConnect()
            .enableReconnection()
            .setReconnectionAttempts(999)
            .setReconnectionDelay(2000)
            .build(),
      );

      _socket!.connect();
      
      _socket!.onConnect((_) {
        print('✅ Socket connected successfully!');
        print('📡 Joining user room: user_$_currentUserId');
        // Join vào room cá nhân để nhận updates
        _socket!.emit('join_user_room', {'userId': _currentUserId});
        print('📤 Emitted join_user_room event');
      });
      
      // Listen for room join confirmation
      _socket!.on('room_joined', (data) {
        print('✅✅ Room join confirmed: $data');
      });

      _socket!.onConnectError((error) {
        print('❌ Socket connect error: $error');
      });

      _socket!.onDisconnect((_) {
        print('❌ Socket disconnected');
      });
      
      _socket!.on('connect_error', (error) {
        print('❌ Socket connection error: $error');
      });
      
      _socket!.on('error', (error) {
        print('❌ Socket error: $error');
      });

      return _socket;
    } catch (e) {
      print('❌ Error initializing socket: $e');
      return null;
    }
  }

  // Lắng nghe event cập nhật điểm tích lũy
  static void listenPointsUpdate(Function(Map<String, dynamic>) callback) {
    _socket?.on('points_updated', (data) {
      print('💰 Points updated: $data');
      callback(data);
    });
  }

  // Lắng nghe thông báo mới
  static void listenNewNotification(Function(Map<String, dynamic>) callback) {
    _socket?.on('new_notification', (data) {
      print('📬 New notification: $data');
      callback(data);
    });
  }

  // Lắng nghe broadcast mới (realtime)
  static void listenNewBroadcast(Function(Map<String, dynamic>) callback) {
    _socket?.on('new_broadcast', (data) {
      print('📢 New broadcast received: $data');
      callback(data);
    });
  }

  // Hủy lắng nghe
  static void removeListener(String event) {
    _socket?.off(event);
  }

  // Disconnect
  static void disconnect() {
    _socket?.disconnect();
    _socket = null;
    _currentUserId = null;
  }

  // Get socket instance
  static IO.Socket? getSocket() {
    return _socket;
  }

  // Get current user ID
  static String? getCurrentUserId() {
    return _currentUserId;
  }
}
