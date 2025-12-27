import 'dart:convert';
import 'package:http/http.dart' as http;
import 'api_config.dart';

class ReviewService {
  // Lấy danh sách order có thể review cho sản phẩm
  static Future<List<dynamic>> getReviewableOrders(String productId, String? userId) async {
    try {
      print('🔍 Getting reviewable orders - userId: $userId, productId: $productId');
      
      if (userId == null || userId.isEmpty) {
        print('❌ No userId provided');
        return [];
      }

      final url = Uri.parse(
        '${ApiConfig.baseUrl}/reviews/product/$productId/reviewable-orders?userId=$userId',
      );

      print('📡 Request URL: $url');
      final response = await http.get(url, headers: ApiConfig.headers);

      print('📡 Response status: ${response.statusCode}');
      print('📡 Response body: ${response.body}');

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true && data['data'] != null) {
          final orders = data['data'] as List<dynamic>;
          print('✅ Found ${orders.length} reviewable orders');
          return orders;
        }
      }
      print('❌ Failed to get reviewable orders');
      return [];
    } catch (e) {
      print('❌ Error getting reviewable orders: $e');
      return [];
    }
  }

  // Kiểm tra có thể review không
  static Future<Map<String, dynamic>> canReview({
    required String userId,
    required String productId,
    required String orderId,
  }) async {
    try {
      final url = Uri.parse(
        '${ApiConfig.baseUrl}/reviews/can-review?userId=$userId&productId=$productId&orderId=$orderId',
      );

      final response = await http.get(url, headers: ApiConfig.headers);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data['data'];
      }
      return {'canReview': false, 'reason': 'Unknown error'};
    } catch (e) {
      print('Error checking can review: $e');
      return {'canReview': false, 'reason': e.toString()};
    }
  }

  // Tạo review
  static Future<Map<String, dynamic>> createReview({
    required String userId,
    required String productId,
    required String orderId,
    required int rating,
    String? comment,
    List<String>? images,
  }) async {
    try {
      print('📝 Creating review:');
      print('   userId: $userId');
      print('   productId: $productId');
      print('   orderId: $orderId');
      print('   rating: $rating');
      print('   images: ${images?.length ?? 0}');
      
      if (userId.isEmpty) {
        throw Exception('User not logged in');
      }

      final url = Uri.parse('${ApiConfig.baseUrl}/reviews');

      final body = jsonEncode({
        'userId': userId,
        'productId': productId,
        'orderId': orderId,
        'rating': rating,
        'comment': comment ?? '',
        'images': images ?? [],
      });
      
      print('📡 Request body: $body');

      final response = await http.post(
        url,
        headers: ApiConfig.headers,
        body: body,
      );

      print('📡 Response status: ${response.statusCode}');
      print('📡 Response body: ${response.body}');

      final data = jsonDecode(response.body);
      
      if (data['success'] == true) {
        print('✅ Review created successfully');
      } else {
        print('❌ Review creation failed: ${data['message']}');
      }
      
      return data;
    } catch (e) {
      print('❌ Error creating review: $e');
      return {'success': false, 'message': e.toString()};
    }
  }

  // Lấy reviews của product
  static Future<List<dynamic>> getProductReviews(String productId) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/reviews/product/$productId');

      final response = await http.get(url, headers: ApiConfig.headers);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data['data']['items'] ?? [];
      }
      return [];
    } catch (e) {
      print('Error getting reviews: $e');
      return [];
    }
  }

  // Lấy rating trung bình
  static Future<Map<String, dynamic>> getAverageRating(String productId) async {
    try {
      final url = Uri.parse('${ApiConfig.baseUrl}/reviews/product/$productId/rating');

      final response = await http.get(url, headers: ApiConfig.headers);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data['data'];
      }
      return {'avgRating': 0.0, 'count': 0};
    } catch (e) {
      print('Error getting average rating: $e');
      return {'avgRating': 0.0, 'count': 0};
    }
  }
}
