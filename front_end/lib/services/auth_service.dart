import 'dart:convert';
import 'package:http/http.dart' as http;
import 'api_config.dart';
import 'storage_service.dart';

class AuthService {
  final StorageService _storage = StorageService();
  /// Đăng ký tài khoản mới
  Future<Map<String, dynamic>> register({
    required String email,
    required String password,
    String? fullName,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/auth/register'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'email': email,
          'password': password,
          if (fullName != null) 'fullName': fullName,
        }),
      );

      final data = json.decode(response.body);

      if (response.statusCode == 201 && data['success'] == true) {
        return {
          'success': true,
          'user': data['data']['user'],
          'message': data['data']['message'],
        };
      } else {
        return {
          'success': false,
          'message': data['data']?['message'] ?? 'Đăng ký thất bại',
        };
      }
    } catch (e) {
      print('Error registering: $e');
      return {
        'success': false,
        'message': 'Lỗi kết nối: $e',
      };
    }
  }

  /// Đăng nhập
  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'email': email,
          'password': password,
        }),
      );

      final data = json.decode(response.body);

      if (response.statusCode == 200 && data['success'] == true) {
        final user = data['data']['user'];
        
        // Kiểm tra role - chỉ cho phép user role
        if (user['role']['role'] != 'User') {
          return {
            'success': false,
            'message': 'Chỉ tài khoản người dùng mới được đăng nhập',
          };
        }

        // Lưu token nếu có (tạm thời dùng user ID làm token)
        // TODO: Backend cần trả về token trong response
        final token = user['id'] ?? ''; // Tạm thời dùng ID làm token
        if (token.isNotEmpty) {
          await _storage.saveToken(token);
          await _storage.saveUser(user);
        }

        return {
          'success': true,
          'user': user,
          'token': token,
          'message': data['data']['message'],
        };
      } else {
        // Login failed - check if requireOTP
        final responseData = data['data'] ?? {};
        
        return {
          'success': false,
          'message': responseData['message'] ?? data['message'] ?? 'Đăng nhập thất bại',
          'requireOTP': responseData['requireOTP'] ?? false,
          'user': responseData['user'],
        };
      }
    } catch (e) {
      print('Error logging in: $e');
      return {
        'success': false,
        'message': 'Lỗi kết nối: $e',
      };
    }
  }

  /// Đăng xuất (xóa local data)
  Future<void> logout() async {
    // TODO: Clear SharedPreferences or local storage
    // await SharedPreferences.getInstance().then((prefs) => prefs.clear());
  }

  /// Cập nhật thông tin profile
  Future<Map<String, dynamic>> updateProfile({
    required String userId,
    required String fullName,
    String? avatarUrl,
  }) async {
    try {
      final body = {
        'fullName': fullName,
        if (avatarUrl != null && avatarUrl.isNotEmpty) 'avatar_url': avatarUrl,
      };

      final response = await http.put(
        Uri.parse('${ApiConfig.baseUrl}/users/$userId'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode(body),
      );

      final data = json.decode(response.body);

      if (response.statusCode == 200 && data['success'] == true) {
        return {
          'success': true,
          'user': data['data'],
          'message': 'Cập nhật thông tin thành công',
        };
      } else {
        return {
          'success': false,
          'message': data['message'] ?? 'Cập nhật thất bại',
        };
      }
    } catch (e) {
      print('Error updating profile: $e');
      return {
        'success': false,
        'message': 'Lỗi kết nối: $e',
      };
    }
  }

  /// Đổi mật khẩu
  Future<Map<String, dynamic>> changePassword({
    required String userId,
    required String currentPassword,
    required String newPassword,
  }) async {
    try {
      final response = await http.put(
        Uri.parse('${ApiConfig.baseUrl}/auth/change-password/$userId'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'currentPassword': currentPassword,
          'newPassword': newPassword,
        }),
      );

      final data = json.decode(response.body);

      if (response.statusCode == 200 && data['success'] == true) {
        return {
          'success': true,
          'message': data['data']['message'] ?? 'Đổi mật khẩu thành công',
        };
      } else {
        return {
          'success': false,
          'message': data['data']['message'] ?? data['message'] ?? 'Đổi mật khẩu thất bại',
        };
      }
    } catch (e) {
      print('Error changing password: $e');
      return {
        'success': false,
        'message': 'Lỗi kết nối: $e',
      };
    }
  }

  /// Xác thực OTP
  Future<Map<String, dynamic>> verifyOTP({
    required String email,
    required String otp,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/auth/verify-otp'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'email': email,
          'otp': otp,
        }),
      );

      final data = json.decode(response.body);

      if (response.statusCode == 200 && data['success'] == true) {
        final user = data['data']?['user'];
        
        // Lưu token và user info sau khi verify thành công
        final token = user?['id'] ?? '';
        if (token.isNotEmpty) {
          await _storage.saveToken(token);
          await _storage.saveUser(user);
        }

        return {
          'success': true,
          'user': user,
          'message': data['data']['message'] ?? 'Xác thực thành công',
        };
      } else {
        return {
          'success': false,
          'message': data['data']?['message'] ?? 'Mã OTP không chính xác',
        };
      }
    } catch (e) {
      print('Error verifying OTP: $e');
      return {
        'success': false,
        'message': 'Lỗi kết nối: $e',
      };
    }
  }

  /// Gửi lại OTP
  Future<Map<String, dynamic>> resendOTP({
    required String email,
  }) async {
    try {
      print('📧 Resending OTP to: $email');
      
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/auth/resend-otp'),
        headers: ApiConfig.headers,
        body: json.encode({
          'email': email,
        }),
      ).timeout(const Duration(seconds: 10));

      print('📨 Resend OTP response status: ${response.statusCode}');
      print('📨 Resend OTP response body: ${response.body}');

      final data = json.decode(response.body);

      if (response.statusCode == 200 && data['success'] == true) {
        return {
          'success': true,
          'message': data['data']?['message'] ?? 'Đã gửi lại mã OTP',
        };
      } else {
        return {
          'success': false,
          'message': data['data']?['message'] ?? data['message'] ?? 'Gửi lại mã thất bại',
        };
      }
    } catch (e) {
      print('❌ Error resending OTP: $e');
      return {
        'success': false,
        'message': 'Lỗi kết nối: ${e.toString()}',
      };
    }
  }

  /// Quên mật khẩu - Gửi OTP
  Future<Map<String, dynamic>> forgotPassword({
    required String email,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/auth/forgot-password'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'email': email,
        }),
      );

      final data = json.decode(response.body);

      if (response.statusCode == 200 && data['success'] == true) {
        return {
          'success': true,
          'message': data['data']?['message'] ?? 'Mã OTP đã được gửi đến email',
          'email': data['data']?['email'],
        };
      } else {
        return {
          'success': false,
          'message': data['data']?['message'] ?? data['message'] ?? 'Gửi OTP thất bại',
        };
      }
    } catch (e) {
      print('Error forgot password: $e');
      return {
        'success': false,
        'message': 'Lỗi kết nối: $e',
      };
    }
  }

  /// Đặt lại mật khẩu với OTP
  Future<Map<String, dynamic>> resetPassword({
    required String email,
    required String otp,
    required String newPassword,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/auth/reset-password'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'email': email,
          'otp': otp,
          'newPassword': newPassword,
        }),
      );

      final data = json.decode(response.body);

      if (response.statusCode == 200 && data['success'] == true) {
        return {
          'success': true,
          'message': data['data']?['message'] ?? 'Đặt lại mật khẩu thành công',
        };
      } else {
        return {
          'success': false,
          'message': data['data']?['message'] ?? data['message'] ?? 'Đặt lại mật khẩu thất bại',
        };
      }
    } catch (e) {
      print('Error reset password: $e');
      return {
        'success': false,
        'message': 'Lỗi kết nối: $e',
      };
    }
  }

  /// Lấy thông tin user hiện tại (refresh user data)
  Future<Map<String, dynamic>> getUserInfo(String userId) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/auth/user/$userId'),
        headers: {'Content-Type': 'application/json'},
      );

      final data = json.decode(response.body);

      if (response.statusCode == 200 && data['success'] == true) {
        return {
          'success': true,
          'user': data['data'],
        };
      } else {
        return {
          'success': false,
          'message': data['data']?['message'] ?? 'Không thể lấy thông tin người dùng',
        };
      }
    } catch (e) {
      print('Error getting user info: $e');
      return {
        'success': false,
        'message': 'Lỗi kết nối: $e',
      };
    }
  }
}
