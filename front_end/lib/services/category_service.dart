import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/category.dart';
import 'api_config.dart';

class CategoryService {
  /// Lấy danh sách categories
  Future<List<Category>> getCategories({
    int page = 1,
    int limit = 100,
  }) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/categories?page=$page&limit=$limit'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          List<dynamic> items = data['data']['items'];
          return items.map((item) => Category.fromJson(item)).toList();
        }
      }
      throw Exception('Failed to load categories');
    } catch (e) {
      print('Error getting categories: $e');
      throw Exception('Error: $e');
    }
  }

  /// Lấy chi tiết 1 category
  Future<Category> getCategoryById(String id) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/categories/$id'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return Category.fromJson(data['data']);
        }
      }
      throw Exception('Failed to load category');
    } catch (e) {
      print('Error getting category: $e');
      throw Exception('Error: $e');
    }
  }

  /// Tạo category mới (Admin)
  Future<Category> createCategory({
    required String name,
    String? description,
    String? imageUrl,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/categories'),
        headers: ApiConfig.headers,
        body: json.encode({
          'name': name,
          'description': description,
          'image_url': imageUrl,
        }),
      );

      if (response.statusCode == 201) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return Category.fromJson(data['data']);
        }
      }
      throw Exception('Failed to create category');
    } catch (e) {
      print('Error creating category: $e');
      throw Exception('Error: $e');
    }
  }

  /// Cập nhật category (Admin)
  Future<Category> updateCategory(
    String id,
    Map<String, dynamic> updateData,
  ) async {
    try {
      final response = await http.put(
        Uri.parse('${ApiConfig.baseUrl}/categories/$id'),
        headers: ApiConfig.headers,
        body: json.encode(updateData),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return Category.fromJson(data['data']);
        }
      }
      throw Exception('Failed to update category');
    } catch (e) {
      print('Error updating category: $e');
      throw Exception('Error: $e');
    }
  }

  /// Xóa category (Admin)
  Future<bool> deleteCategory(String id) async {
    try {
      final response = await http.delete(
        Uri.parse('${ApiConfig.baseUrl}/categories/$id'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['success'] == true;
      }
      return false;
    } catch (e) {
      print('Error deleting category: $e');
      return false;
    }
  }
}
