import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/product.dart';
import 'api_config.dart';

class FavoriteService {
  /// Lấy danh sách favorites
  Future<List<Product>> getFavorites(String userId) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/favorites?userId=$userId'),
        headers: {
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          List<dynamic> items = data['data']['items'] ?? [];
          return items.map((item) => Product.fromJson(item)).toList();
        }
      }
      throw Exception('Failed to load favorites');
    } catch (e) {
      print('Error getting favorites: $e');
      throw Exception('Error: $e');
    }
  }

  /// Kiểm tra xem product có được favorite không
  Future<bool> checkFavorite(String userId, String productId) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/favorites/check/$productId?userId=$userId'),
        headers: {
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return data['data']['isFavorite'] ?? false;
        }
      }
      return false;
    } catch (e) {
      print('Error checking favorite: $e');
      return false;
    }
  }

  /// Toggle favorite (thêm nếu chưa có, xóa nếu đã có)
  Future<Map<String, dynamic>> toggleFavorite(String userId, String productId) async {
    try {
      print('🌐 API Call: POST ${ApiConfig.baseUrl}/favorites/toggle');
      print('📦 Body: {"userId": "$userId", "productId": "$productId"}');
      
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/favorites/toggle'),
        headers: {
          'Content-Type': 'application/json',
        },
        body: json.encode({
          'userId': userId,
          'productId': productId,
        }),
      );

      print('📡 Response status: ${response.statusCode}');
      print('📡 Response body: ${response.body}');

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return {
            'success': true,
            'isFavorite': data['data']['isFavorite'] ?? false,
            'action': data['data']['action'] ?? 'unknown',
          };
        } else {
          print('❌ API returned success=false: ${data['message']}');
          return {
            'success': false,
            'message': data['message'] ?? 'Unknown error',
          };
        }
      }
      print('❌ HTTP ${response.statusCode}: ${response.body}');
      throw Exception('Failed to toggle favorite');
    } catch (e) {
      print('❌ Error toggling favorite: $e');
      throw Exception('Error: $e');
    }
  }

  /// Thêm vào favorite
  Future<bool> addFavorite(String token, String productId) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/favorites'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: json.encode({
          'productId': productId,
        }),
      );

      if (response.statusCode == 201) {
        final data = json.decode(response.body);
        return data['success'] == true;
      }
      return false;
    } catch (e) {
      print('Error adding favorite: $e');
      return false;
    }
  }

  /// Xóa khỏi favorite
  Future<bool> removeFavorite(String token, String productId) async {
    try {
      final response = await http.delete(
        Uri.parse('${ApiConfig.baseUrl}/favorites/$productId'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['success'] == true;
      }
      return false;
    } catch (e) {
      print('Error removing favorite: $e');
      return false;
    }
  }

  /// Đếm số lượng favorites
  Future<int> getFavoriteCount(String token) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/favorites/count'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return data['data']['count'] ?? 0;
        }
      }
      return 0;
    } catch (e) {
      print('Error getting favorite count: $e');
      return 0;
    }
  }
}

