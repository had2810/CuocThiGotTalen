import 'dart:convert';
import 'package:http/http.dart' as http;
import '../../models/category.dart';
import '../../models/product.dart';
import '../../services/api_config.dart';
import '../models/order.dart';

class AdminService {
  // ==================== CATEGORIES ====================
  
  /// Lấy danh sách categories với phân trang
  Future<Map<String, dynamic>> getCategories({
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
          List<Category> items = (data['data']['items'] as List)
              .map((item) => Category.fromJson(item))
              .toList();
          
          return {
            'items': items,
            'total': data['data']['total'] ?? items.length,
            'page': data['data']['page'] ?? page,
            'totalPages': data['data']['totalPages'] ?? 1,
          };
        }
      }
      throw Exception('Failed to load categories');
    } catch (e) {
      print('Error getting categories: $e');
      rethrow;
    }
  }

  /// Tạo category mới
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

      if (response.statusCode == 201 || response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return Category.fromJson(data['data']);
        }
      }
      throw Exception('Failed to create category');
    } catch (e) {
      print('Error creating category: $e');
      rethrow;
    }
  }

  /// Cập nhật category
  Future<Category> updateCategory(
    String id, {
    String? name,
    String? description,
    String? imageUrl,
  }) async {
    try {
      Map<String, dynamic> updateData = {};
      if (name != null) updateData['name'] = name;
      if (description != null) updateData['description'] = description;
      if (imageUrl != null) updateData['image_url'] = imageUrl;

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
      rethrow;
    }
  }

  /// Xóa category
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

  // ==================== PRODUCTS ====================
  
  /// Lấy danh sách products với phân trang
  Future<Map<String, dynamic>> getProducts({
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
        url += '&q=${Uri.encodeComponent(search)}';
      }

      final response = await http.get(Uri.parse(url));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          List<Product> items = (data['data']['items'] as List)
              .map((item) => Product.fromJson(item))
              .toList();
          
          return {
            'items': items,
            'total': data['data']['total'] ?? items.length,
            'page': data['data']['page'] ?? page,
            'totalPages': data['data']['totalPages'] ?? 1,
          };
        }
      }
      throw Exception('Failed to load products');
    } catch (e) {
      print('Error getting products: $e');
      rethrow;
    }
  }

  /// Tạo product mới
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

      if (response.statusCode == 201 || response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return Product.fromJson(data['data']);
        }
      }
      throw Exception('Failed to create product');
    } catch (e) {
      print('Error creating product: $e');
      rethrow;
    }
  }

  /// Cập nhật product
  Future<Product> updateProduct(
    String id, {
    String? name,
    double? price,
    String? description,
    String? category,
    List<String>? images,
  }) async {
    try {
      Map<String, dynamic> updateData = {};
      if (name != null) updateData['name'] = name;
      if (price != null) updateData['price'] = price;
      if (description != null) updateData['description'] = description;
      if (category != null) updateData['category'] = category;
      if (images != null) updateData['images'] = images;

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
      rethrow;
    }
  }

  /// Xóa product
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

  // ==================== ORDERS ====================
  
  /// Lấy danh sách tất cả orders
  Future<List<Order>> getAllOrders({
    int page = 1,
    int limit = 50,
    String? status,
  }) async {
    try {
      String url = '${ApiConfig.baseUrl}/orders?page=$page&limit=$limit';
      if (status != null && status.isNotEmpty) {
        url += '&status=$status';
      }

      final response = await http.get(Uri.parse(url));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          List<dynamic> items = data['data']['items'] ?? data['data'];
          return items.map((item) => Order.fromJson(item)).toList();
        }
      }
      throw Exception('Failed to load orders');
    } catch (e) {
      print('Error getting orders: $e');
      rethrow;
    }
  }

  /// Cập nhật trạng thái order
  Future<Order> updateOrderStatus(String orderId, String status) async {
    try {
      final response = await http.put(
        Uri.parse('${ApiConfig.baseUrl}/orders/$orderId'),
        headers: ApiConfig.headers,
        body: json.encode({'status': status}),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return Order.fromJson(data['data']);
        }
      }
      throw Exception('Failed to update order status');
    } catch (e) {
      print('Error updating order status: $e');
      rethrow;
    }
  }

  /// Lấy chi tiết order
  Future<Order> getOrderById(String orderId) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/orders/$orderId'),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return Order.fromJson(data['data']);
        }
      }
      throw Exception('Failed to load order');
    } catch (e) {
      print('Error getting order: $e');
      rethrow;
    }
  }

  // ==================== STATISTICS ====================
  
  /// Lấy thống kê tổng quan
  Future<Map<String, dynamic>> getDashboardStats() async {
    try {
      // Lấy dữ liệu từ nhiều endpoints
      final categories = await getCategories();
      final products = await getProducts();
      final orders = await getAllOrders();

      // Tính toán thống kê
      double totalRevenue = 0;
      int completedOrders = 0;
      
      for (var order in orders) {
        if (order.status == 'completed') {
          totalRevenue += order.totalAmount;
          completedOrders++;
        }
      }

      return {
        'totalCategories': categories['total'],
        'totalProducts': products['total'],
        'totalOrders': orders.length,
        'completedOrders': completedOrders,
        'pendingOrders': orders.where((o) => o.status == 'pending').length,
        'totalRevenue': totalRevenue,
      };
    } catch (e) {
      print('Error getting dashboard stats: $e');
      return {
        'totalCategories': 0,
        'totalProducts': 0,
        'totalOrders': 0,
        'completedOrders': 0,
        'pendingOrders': 0,
        'totalRevenue': 0.0,
      };
    }
  }
}
