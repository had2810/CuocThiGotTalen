import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/product.dart';

class RecentlyViewedService {
  static const String _key = 'recently_viewed_products';
  static const int _maxItems = 10; // Giới hạn 10 sản phẩm gần đây

  // Thêm sản phẩm vào danh sách xem gần đây
  static Future<void> addProduct(Product product) async {
    if (product.id == null) return;
    
    final prefs = await SharedPreferences.getInstance();
    final List<String> recentList = prefs.getStringList(_key) ?? [];
    
    // Convert product to JSON string
    final productJson = jsonEncode({
      'id': product.id,
      'title': product.title,
      'description': product.description,
      'image': product.image,
      'images': product.images,
      'price': product.price,
      'originalPrice': product.originalPrice,
      'discount': product.discount,
      'seller': product.seller,
      'category': product.category,
      'rate': product.rate,
      'soldCount': product.soldCount,
      'viewedAt': DateTime.now().toIso8601String(),
    });
    
    // Xóa sản phẩm cũ nếu đã tồn tại (để đưa lên đầu)
    recentList.removeWhere((item) {
      final Map<String, dynamic> data = jsonDecode(item);
      return data['id'] == product.id;
    });
    
    // Thêm vào đầu danh sách
    recentList.insert(0, productJson);
    
    // Giới hạn số lượng
    if (recentList.length > _maxItems) {
      recentList.removeRange(_maxItems, recentList.length);
    }
    
    await prefs.setStringList(_key, recentList);
  }

  // Lấy danh sách sản phẩm xem gần đây
  static Future<List<Product>> getRecentlyViewed() async {
    final prefs = await SharedPreferences.getInstance();
    final List<String> recentList = prefs.getStringList(_key) ?? [];
    
    return recentList.map((item) {
      final Map<String, dynamic> data = jsonDecode(item);
      return Product.fromJson(data);
    }).toList();
  }

  // Xóa một sản phẩm khỏi danh sách
  static Future<void> removeProduct(String productId) async {
    final prefs = await SharedPreferences.getInstance();
    final List<String> recentList = prefs.getStringList(_key) ?? [];
    
    recentList.removeWhere((item) {
      final Map<String, dynamic> data = jsonDecode(item);
      return data['id'] == productId;
    });
    
    await prefs.setStringList(_key, recentList);
  }

  // Xóa toàn bộ lịch sử
  static Future<void> clearAll() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_key);
  }
}
