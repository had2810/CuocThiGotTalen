import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'dart:convert';
import '../models/user.dart';
import '../services/auth_service.dart';
import '../services/socket_service.dart';

class UserProvider extends ChangeNotifier {
  User? _currentUser;
  String? _token;
  bool _isLoggedIn = false;

  User? get currentUser => _currentUser;
  String? get token => _token;
  bool get isLoggedIn => _isLoggedIn;
  String? get userId => _currentUser?.id;

  UserProvider() {
    _loadUser();
    _initSocketListeners();
  }

  // Khởi tạo socket listeners cho real-time updates
  void _initSocketListeners() {
    SocketService.listenPointsUpdate((data) {
      print('💰 Received points update in provider: $data');
      
      if (_currentUser != null && data['points'] != null) {
        // Cập nhật điểm tích lũy real-time
        _currentUser = User(
          id: _currentUser!.id,
          email: _currentUser!.email,
          fullName: _currentUser!.fullName,
          avatarUrl: _currentUser!.avatarUrl,
          status: _currentUser!.status,
          role: _currentUser!.role,
          createdAt: _currentUser!.createdAt,
          loyaltyPoints: data['points'], // Cập nhật điểm mới
        );
        
        // Lưu vào SharedPreferences
        _saveUserToStorage();
        
        notifyListeners();
        print('✅ Points updated to: ${data['points']} (+${data['pointsAdded'] ?? 0})');
      }
    });
  }

  // Helper: Lưu user vào storage
  Future<void> _saveUserToStorage() async {
    try {
      if (_currentUser != null) {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('current_user', json.encode(_currentUser!.toJson()));
      }
    } catch (e) {
      print('❌ Error saving user to storage: $e');
    }
  }

  /// Load user từ SharedPreferences
  Future<void> _loadUser() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final userJson = prefs.getString('current_user');
      final savedToken = prefs.getString('auth_token');
      
      print('🔍 Loading user from storage...');
      print('📦 User JSON: ${userJson != null ? "Found" : "Not found"}');
      
      if (savedToken != null) {
        print('🔑 Loaded token length: ${savedToken.length}');
        final tokenPreview = savedToken.length > 50 ? savedToken.substring(0, 50) + '...' : savedToken;
        print('🔑 Loaded token: $tokenPreview');
      } else {
        print('🔑 Token: Not found');
      }
      
      if (userJson != null && savedToken != null) {
        final userData = json.decode(userJson);
        _currentUser = User.fromJson(userData);
        _token = savedToken;
        _isLoggedIn = true;
        notifyListeners();
        print('✅ User loaded from storage: ${_currentUser?.email}');
      } else {
        print('⚠️ No user or token found in storage');
      }
    } catch (e) {
      print('❌ Error loading user: $e');
    }
  }

  /// Set user sau khi login
  Future<void> setUser(User user, String token) async {
    try {
      _currentUser = user;
      _token = token;
      _isLoggedIn = true;
      
      print('💾 Saving user and token...');
      print('   User: ${user.email}');
      print('   Token length: ${token.length}');
      final tokenPreview = token.length > 50 ? token.substring(0, 50) + '...' : token;
      print('   Token: $tokenPreview');
      
      // Lưu vào SharedPreferences
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('current_user', json.encode(user.toJson()));
      await prefs.setString('auth_token', token);
      
      // Verify token đã lưu
      final savedToken = prefs.getString('auth_token');
      print('   Verified saved token length: ${savedToken?.length}');
      print('   Tokens match: ${savedToken == token}');
      
      notifyListeners();
      print('✅ User set: ${user.email}');
      print('✅ Token saved');
    } catch (e) {
      print('❌ Error setting user: $e');
    }
  }

  /// Logout - xóa user
  Future<void> logout() async {
    try {
      print('🚪 Logging out...');
      
      // Disconnect socket trước khi logout
      SocketService.disconnect();
      
      _currentUser = null;
      _token = null;
      _isLoggedIn = false;
      
      // Xóa khỏi SharedPreferences
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('current_user');
      await prefs.remove('auth_token');
      // Không xóa saved_accounts để giữ danh sách tài khoản đã ghi nhớ
      
      // Verify đã xóa
      final check = prefs.getString('auth_token');
      print('🔍 Token after logout: ${check ?? "CLEARED"}');
      
      notifyListeners();
      print('✅ User logged out');
    } catch (e) {
      print('❌ Error logging out: $e');
    }
  }

  @override
  void dispose() {
    SocketService.removeListener('points_updated');
    super.dispose();
  }

  /// Update user info
  Future<void> updateUser(User user) async {
    if (_token != null) {
      await setUser(user, _token!);
    }
  }

  /// Refresh user data từ API
  Future<void> refreshUserData() async {
    if (_currentUser?.id == null) {
      print('⚠️ No user ID to refresh');
      return;
    }

    try {
      print('🔄 Refreshing user data for: ${_currentUser!.id}');
      
      final authService = AuthService();
      final result = await authService.getUserInfo(_currentUser!.id);
      
      if (result['success'] == true && result['user'] != null) {
        final updatedUser = User.fromJson(result['user']);
        
        // Cập nhật user mới nhưng giữ nguyên token
        if (_token != null) {
          await setUser(updatedUser, _token!);
          print('✅ User data refreshed. Loyalty points: ${updatedUser.loyaltyPoints}');
        }
      } else {
        print('⚠️ Failed to refresh user data: ${result['message']}');
      }
    } catch (e) {
      print('❌ Error refreshing user data: $e');
    }
  }
}
