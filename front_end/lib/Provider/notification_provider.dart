import 'package:flutter/material.dart';
import '../services/socket_service.dart';
import '../services/notification_service.dart';

class NotificationProvider extends ChangeNotifier {
  int _unreadCount = 0;
  List<dynamic> _notifications = [];
  bool _isLoading = false;

  int get unreadCount => _unreadCount;
  List<dynamic> get notifications => _notifications;
  bool get isLoading => _isLoading;

  NotificationProvider() {
    _initSocketListeners();
  }

  // Khởi tạo socket listeners
  void _initSocketListeners() {
    SocketService.listenNewNotification((data) {
      print('📬 Received new notification in provider: $data');
      
      // Cập nhật unread count
      if (data['unreadCount'] != null) {
        _unreadCount = data['unreadCount'];
      }
      
      // Thêm notification mới vào đầu danh sách
      if (data['notification'] != null) {
        _notifications.insert(0, data['notification']);
      }
      
      notifyListeners();
    });
  }

  // Load notifications
  Future<void> loadNotifications(String userId, {int page = 1, int limit = 20}) async {
    try {
      _isLoading = true;
      notifyListeners();

      final result = await NotificationService.getNotifications(userId, page: page, limit: limit);
      
      if (result['success'] == true) {
        _notifications = result['notifications'] ?? [];
        _unreadCount = result['unreadCount'] ?? 0;
      }
    } catch (e) {
      print('❌ Error loading notifications: $e');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  // Refresh unread count
  Future<void> refreshUnreadCount(String userId) async {
    try {
      _unreadCount = await NotificationService.getUnreadCount(userId);
      notifyListeners();
    } catch (e) {
      print('❌ Error refreshing unread count: $e');
    }
  }

  // Mark as read
  Future<void> markAsRead(String notificationId, String userId) async {
    try {
      final success = await NotificationService.markAsRead(notificationId, userId);
      if (success) {
        // Cập nhật local
        final index = _notifications.indexWhere((n) => n['_id'] == notificationId);
        if (index != -1) {
          _notifications[index]['isRead'] = true;
          if (_unreadCount > 0) _unreadCount--;
          notifyListeners();
        }
      }
    } catch (e) {
      print('❌ Error marking as read: $e');
    }
  }

  // Mark all as read
  Future<void> markAllAsRead(String userId) async {
    try {
      final success = await NotificationService.markAllAsRead(userId);
      if (success) {
        // Cập nhật local
        for (var notification in _notifications) {
          notification['isRead'] = true;
        }
        _unreadCount = 0;
        notifyListeners();
      }
    } catch (e) {
      print('❌ Error marking all as read: $e');
    }
  }

  @override
  void dispose() {
    SocketService.removeListener('new_notification');
    super.dispose();
  }
}
