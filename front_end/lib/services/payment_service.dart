import 'dart:convert';
import 'package:http/http.dart' as http;
import 'api_config.dart';
import 'package:url_launcher/url_launcher.dart';

class PaymentService {
  // Tạo link thanh toán MoMo
  static Future<Map<String, dynamic>> createMoMoPayment({
    required String orderId,
    required double amount,
  }) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/payments/momo');
      
      final response = await http.post(
        url,
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true', // Bypass ngrok warning page
        },
        body: jsonEncode({
          'orderId': orderId,
          'amount': amount,
        }),
      );

      print('📦 Payment Response Status: ${response.statusCode}');
      print('📦 Payment Response Body: ${response.body}');

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true) {
          print('✅ Payment URL: ${data['data']['payUrl']}');
          return {
            'success': true,
            'payUrl': data['data']['payUrl'],
            'message': data['data']['message'],
          };
        } else {
          return {
            'success': false,
            'message': data['message'] ?? 'Tạo link thanh toán thất bại',
          };
        }
      } else {
        return {
          'success': false,
          'message': 'Lỗi server: ${response.statusCode}',
        };
      }
    } catch (e) {
      return {
        'success': false,
        'message': 'Lỗi kết nối: $e',
      };
    }
  }

  // Mở app MoMo với link thanh toán
  static Future<bool> openMoMoApp(String payUrl) async {
    try {
      print('🔗 Attempting to open MoMo URL: $payUrl');
      
      final Uri url = Uri.parse(payUrl);
      
      // Thử mở URL
      final bool launched = await launchUrl(
        url,
        mode: LaunchMode.externalApplication, // Mở ứng dụng bên ngoài
      );
      
      if (launched) {
        print('✅ Successfully opened MoMo app');
        return true;
      } else {
        print('❌ Failed to launch URL');
        return false;
      }
    } catch (e) {
      print('❌ Error opening MoMo app: $e');
      return false;
    }
  }
}
