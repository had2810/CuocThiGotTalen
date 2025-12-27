import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/product.dart';
import 'api_config.dart';

class ProductService {
  /// Lấy danh sách products
  Future<List<Product>> getProducts({
    int page = 1,
    int limit = 20,
    String? category,
    String? search,
  }) async {
    try {
      String url = '${ApiConfig.baseUrl}/products?page=$page&limit=$limit';
      if (category != null && category.isNotEmpty) {
        url += '&category=${Uri.encodeComponent(category)}';
      }
      if (search != null && search.isNotEmpty) {
        // Encode search query để xử lý tiếng Việt và ký tự đặc biệt
        final encodedSearch = Uri.encodeComponent(search.trim());
        url += '&q=$encodedSearch';
        print('🔍 Searching with query: "$search" (encoded: "$encodedSearch")');
      }

      print('📡 Request URL: $url');
      final response = await http.get(Uri.parse(url));

      print('📡 Response status: ${response.statusCode}');
      print('📡 Response body: ${response.body.substring(0, response.body.length > 500 ? 500 : response.body.length)}');

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true && data['data'] != null && data['data']['items'] != null) {
          List<dynamic> items = data['data']['items'];
          return items.map((item) => Product.fromJson(item)).toList();
        } else {
          print('❌ API returned success=false or missing data: ${data}');
          throw Exception('Failed to load products: ${data['message'] ?? 'Unknown error'}');
        }
      } else {
        print('❌ HTTP error ${response.statusCode}: ${response.body}');
        throw Exception('HTTP ${response.statusCode}: Failed to load products');
      }
    } catch (e) {
      print('❌ Error getting products: $e');
      throw Exception('Error: $e');
    }
  }

  /// Lấy sản phẩm có rating cao (Món phải thử)
  Future<List<Product>> getTopRatedProducts({int limit = 6}) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/products?page=1&limit=$limit&sortBy=rate&order=desc'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          List<dynamic> items = data['data']['items'];
          return items.map((item) => Product.fromJson(item)).toList();
        }
      }
      throw Exception('Failed to load top rated products');
    } catch (e) {
      print('Error getting top rated products: $e');
      return [];
    }
  }

  /// Lấy sản phẩm đang khuyến mãi
  Future<List<Product>> getDiscountedProducts({int limit = 10}) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/products?page=1&limit=$limit'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          List<dynamic> items = data['data']['items'];
          // Lọc những sản phẩm có discount > 0
          return items
              .map((item) => Product.fromJson(item))
              .where((product) => product.hasDiscount)
              .toList();
        }
      }
      throw Exception('Failed to load discounted products');
    } catch (e) {
      print('Error getting discounted products: $e');
      return [];
    }
  }

  /// Lấy chi tiết 1 product
  Future<Product> getProductById(String id) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/products/$id'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return Product.fromJson(data['data']);
        }
      }
      throw Exception('Failed to load product');
    } catch (e) {
      print('Error getting product: $e');
      throw Exception('Error: $e');
    }
  }

  /// Tạo product mới (Admin)
  Future<Product> createProduct({
    required String name,
    required double price,
    String? description,
    String? category,
    List<String>? images,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/products'),
        headers: ApiConfig.headers,
        body: json.encode({
          'name': name,
          'price': price,
          'description': description,
          'category': category,
          'images': images ?? [],
        }),
      );

      if (response.statusCode == 201) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return Product.fromJson(data['data']);
        }
      }
      throw Exception('Failed to create product');
    } catch (e) {
      print('Error creating product: $e');
      throw Exception('Error: $e');
    }
  }

  /// Cập nhật product (Admin)
  Future<Product> updateProduct(
    String id,
    Map<String, dynamic> updateData,
  ) async {
    try {
      final response = await http.put(
        Uri.parse('${ApiConfig.baseUrl}/products/$id'),
        headers: ApiConfig.headers,
        body: json.encode(updateData),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return Product.fromJson(data['data']);
        }
      }
      throw Exception('Failed to update product');
    } catch (e) {
      print('Error updating product: $e');
      throw Exception('Error: $e');
    }
  }

  /// Xóa product (Admin)
  Future<bool> deleteProduct(String id) async {
    try {
      final response = await http.delete(
        Uri.parse('${ApiConfig.baseUrl}/products/$id'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['success'] == true;
      }
      return false;
    } catch (e) {
      print('Error deleting product: $e');
      return false;
    }
  }
}
