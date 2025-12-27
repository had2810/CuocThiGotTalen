import 'dart:convert';
import 'package:http/http.dart' as http;
import 'api_config.dart';
import '../models/notification.dart';

class NotificationService {
  // Lấy danh sách thông báo
  static Future<Map<String, dynamic>> getNotifications(
    String userId, {
    int page = 1,
    int limit = 20,
    bool unreadOnly = false,
  }) async {
    try {
      final url = Uri.parse(
        '${ApiConfig.baseUrl}/notifications/$userId?page=$page&limit=$limit&unreadOnly=$unreadOnly',
      );

      final response = await http.get(url);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true) {
          final result = data['data'];
          return {
            'success': true,
            'notifications': (result['notifications'] as List)
                .map((json) => AppNotification.fromJson(json))
                .toList(),
            'total': result['total'] ?? 0,
            'unreadCount': result['unreadCount'] ?? 0,
          };
        }
      }
      return {'success': false, 'notifications': [], 'total': 0, 'unreadCount': 0};
    } catch (e) {
      print('Error getting notifications: $e');
      return {'success': false, 'notifications': [], 'total': 0, 'unreadCount': 0};
    }
  }

  // Đếm thông báo chưa đọc
  static Future<int> getUnreadCount(String userId) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/notifications/$userId/unread-count');
      final response = await http.get(url);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true) {
          return data['data']['count'] ?? 0;
        }
      }
      return 0;
    } catch (e) {
      print('Error getting unread count: $e');
      return 0;
    }
  }

  // Đánh dấu đã đọc
  static Future<bool> markAsRead(String notificationId, String userId) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/notifications/$notificationId/read');
      final response = await http.put(
        url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'userId': userId}),
      );

      return response.statusCode == 200;
    } catch (e) {
      print('Error marking as read: $e');
      return false;
    }
  }

  // Đánh dấu tất cả đã đọc
  static Future<bool> markAllAsRead(String userId) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/notifications/$userId/read-all');
      final response = await http.put(url);

      return response.statusCode == 200;
    } catch (e) {
      print('Error marking all as read: $e');
      return false;
    }
  }

  // Xóa thông báo
  static Future<bool> deleteNotification(String notificationId, String userId) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/notifications/$notificationId');
      final response = await http.delete(
        url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'userId': userId}),
      );

      return response.statusCode == 200;
    } catch (e) {
      print('Error deleting notification: $e');
      return false;
    }
  }

  // Lấy broadcast chưa xem (khi login)
  static Future<List<AppNotification>> getUnseenBroadcasts(String userId) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/notifications/$userId/broadcasts');
      final response = await http.get(url);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true) {
          final List broadcasts = data['data'] ?? [];
          return broadcasts.map((json) => AppNotification.fromJson(json)).toList();
        }
      }
      return [];
    } catch (e) {
      print('Error getting unseen broadcasts: $e');
      return [];
    }
  }

  // Đánh dấu broadcast đã xem
  static Future<bool> markBroadcastAsSeen(String notificationId, String userId) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/notifications/$notificationId/seen');
      final response = await http.put(
        url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'userId': userId}),
      );

      return response.statusCode == 200;
    } catch (e) {
      print('Error marking broadcast as seen: $e');
      return false;
    }
  }
}
