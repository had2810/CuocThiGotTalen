import 'dart:convert';
import 'package:http/http.dart' as http;
import 'api_config.dart';

class CouponService {
  // Validate coupon trước khi apply
  static Future<Map<String, dynamic>> validateCoupon({
    required String code,
    required String userId,
    required double cartTotal,
    List<Map<String, dynamic>>? cartItems,
  }) async {
    try {
      print('🎫 Validating coupon: $code');
      print('   userId: $userId');
      print('   cartTotal: $cartTotal');
      
      final url = Uri.parse('${ApiConfig.baseUrl}/coupons/validate');
      
      final body = {
        'code': code.toUpperCase(),
        'userId': userId,
        'cartTotal': cartTotal,
      };
      
      if (cartItems != null) {
        body['cartItems'] = cartItems;
      }
      
      print('📡 Request body: $body');
      
      final response = await http.post(
        url,
        headers: ApiConfig.headers,
        body: jsonEncode(body),
      );

      print('📡 Response status: ${response.statusCode}');
      print('📡 Response body: ${response.body}');

      final data = jsonDecode(response.body);
      
      if (response.statusCode == 200 && data['success'] == true) {
        final validationData = data['data'];
        print('✅ Coupon validated successfully');
        print('   Valid: ${validationData['valid']}');
        print('   Discount: ${validationData['discount']}');
        print('   Final Total: ${validationData['finalTotal']}');
        
        return {
          'success': true,
          'valid': validationData['valid'] ?? false,
          'message': validationData['message'] ?? '',
          'discount': validationData['discount']?.toDouble() ?? 0.0,
          'finalTotal': validationData['finalTotal']?.toDouble() ?? cartTotal,
          'coupon': validationData['coupon'],
        };
      } else {
        print('❌ Coupon validation failed: ${data['message']}');
        return {
          'success': false,
          'valid': false,
          'message': data['message'] ?? 'Mã giảm giá không hợp lệ',
          'discount': 0.0,
          'finalTotal': cartTotal,
        };
      }
    } catch (e) {
      print('❌ Error validating coupon: $e');
      return {
        'success': false,
        'valid': false,
        'message': 'Lỗi kết nối: $e',
        'discount': 0.0,
        'finalTotal': cartTotal,
      };
    }
  }

  // Lấy danh sách coupon khả dụng cho user
  static Future<List<dynamic>> getAvailableCoupons({
    String? userId,
    double? minOrderAmount,
  }) async {
    try {
      var url = '${ApiConfig.baseUrl}/coupons?isActive=true';
      
      if (minOrderAmount != null) {
        url += '&minOrderAmount=$minOrderAmount';
      }
      
      final response = await http.get(
        Uri.parse(url),
        headers: ApiConfig.headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true) {
          return data['data']['items'] ?? [];
        }
      }
      return [];
    } catch (e) {
      print('Error getting available coupons: $e');
      return [];
    }
  }
}
