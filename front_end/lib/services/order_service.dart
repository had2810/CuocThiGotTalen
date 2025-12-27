import 'dart:convert';
import 'dart:async';
import 'package:http/http.dart' as http;
import 'api_config.dart';

class OrderService {
  // Tạo đơn hàng mới
  static Future<Map<String, dynamic>> createOrder({
    required String userId,
    required List<Map<String, dynamic>> items,
    required double totalAmount,
    required String pickupDate,
    required String slotId,
    required String mealType,
    String paymentMethod = 'MoMo',
    String? couponCode,
    int? pointsToUse,
  }) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/orders');
      
      final requestBody = {
        'userId': userId,
        'items': items,
        'totalAmount': totalAmount,
        'paymentMethod': paymentMethod,
        'pickupDate': pickupDate,
        'slotId': slotId,
        'mealType': mealType,
      };
      
      // Thêm couponCode nếu có
      if (couponCode != null && couponCode.isNotEmpty) {
        requestBody['couponCode'] = couponCode.toUpperCase();
        print('🎫 Creating order with coupon: $couponCode');
      }

      // Thêm pointsToUse nếu có
      if (pointsToUse != null && pointsToUse > 0) {
        requestBody['pointsToUse'] = pointsToUse;
        print('⭐ Creating order with points: $pointsToUse');
      }
      
      final response = await http.post(
        url,
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true',
        },
        body: jsonEncode(requestBody),
      );

      if (response.statusCode == 201 || response.statusCode == 200) {
        final data = jsonDecode(response.body);
        print('📦 Order Response: $data');
        
        if (data['success'] == true) {
          return {
            'success': true,
            'order': data['data']['order'] ?? data['data'],
          };
        } else {
          return {
            'success': false,
            'message': data['message'] ?? 'Tạo đơn hàng thất bại',
          };
        }
      } else {
        // Parse error message from backend
        print('❌ Error response status: ${response.statusCode}');
        print('❌ Error response body: ${response.body}');
        
        try {
          final errorData = jsonDecode(response.body);
          print('❌ Parsed error data: $errorData');
          
          final errorMessage = errorData['data']?['message']
              ?? errorData['error']?['message'] 
              ?? errorData['error'] 
              ?? errorData['message'] 
              ?? 'Lỗi server: ${response.statusCode}';
              
          return {
            'success': false,
            'message': errorMessage,
          };
        } catch (e) {
          print('❌ Failed to parse error: $e');
          return {
            'success': false,
            'message': 'Lỗi server: ${response.statusCode}',
          };
        }
      }
    } catch (e) {
      return {
        'success': false,
        'message': 'Lỗi kết nối: $e',
      };
    }
  }

  // Lấy danh sách đơn hàng của user
  static Future<List<dynamic>> getUserOrders(String userId) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/orders/user/$userId');
      
      final response = await http.get(
        url,
        headers: {'ngrok-skip-browser-warning': 'true'},
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true) {
          return data['data'] ?? [];
        }
      }
      return [];
    } catch (e) {
      print('Lỗi lấy danh sách đơn hàng: $e');
      return [];
    }
  }

  // Lấy chi tiết đơn hàng với retry logic
  static Future<Map<String, dynamic>?> getOrderById(
    String orderId, {
    int maxRetries = 3,
    Duration retryDelay = const Duration(seconds: 2),
  }) async {
    int attempts = 0;
    
    while (attempts < maxRetries) {
      try {
        final url = Uri.parse('${ApiConfig.baseUrl}/orders/$orderId');
        
        final response = await http.get(
          url,
          headers: {'ngrok-skip-browser-warning': 'true'},
        ).timeout(
          const Duration(seconds: 10),
          onTimeout: () {
            throw TimeoutException('Request timeout');
          },
        );

        if (response.statusCode == 200) {
          final data = jsonDecode(response.body);
          if (data['success'] == true) {
            return data['data'];
          }
        }
        return null;
      } catch (e) {
        attempts++;
        print('⚠️ Lỗi lấy đơn hàng (attempt $attempts/$maxRetries): $e');
        
        if (attempts >= maxRetries) {
          print('❌ Đã thử $maxRetries lần, không thể lấy đơn hàng');
          return null;
        }
        
        // Đợi trước khi thử lại
        await Future.delayed(retryDelay);
      }
    }
    
    return null;
  }
}
