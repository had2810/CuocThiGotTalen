import 'dart:convert';
import 'package:http/http.dart' as http;
import 'api_config.dart';
import '../models/menu.dart';
import '../models/product.dart';

class MenuService {
  /// Lấy menu available cho ngày và bữa ăn cụ thể (trả về DailyMenu object)
  /// 
  /// [date] - Ngày theo định dạng YYYY-MM-DD
  /// [mealType] - "breakfast" hoặc "lunch"
  /// 
  /// Returns DailyMenu object hoặc null nếu không có menu
  static Future<DailyMenu?> getAvailableMenu({
    required String date,
    required String mealType,
  }) async {
    try {
      final url = Uri.parse(
        '${ApiConfig.baseUrl}/menus/public/available?date=$date&mealType=$mealType'
      );
      
      print('🍽️ Fetching menu: $url');
      
      final response = await http.get(
        url,
        headers: {'ngrok-skip-browser-warning': 'true'},
      );
      
      print('📊 Menu response status: ${response.statusCode}');

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true && data['data'] != null) {
          final menu = DailyMenu.fromJson(data['data']);
          print('✅ Menu found: ${menu.items.length} items, ${menu.availableItemsCount} available');
          return menu;
        }
      } else if (response.statusCode == 404) {
        print('⚠️ No menu available for $date - $mealType');
        return null;
      }
      
      return null;
    } catch (e) {
      print('❌ Error fetching menu: $e');
      return null;
    }
  }

  /// Lấy menu available dạng raw data (backward compatibility)
  static Future<Map<String, dynamic>?> getAvailableMenuRaw({
    required String date,
    required String mealType,
  }) async {
    try {
      final url = Uri.parse(
        '${ApiConfig.baseUrl}/menus/public/available?date=$date&mealType=$mealType'
      );
      
      final response = await http.get(
        url,
        headers: {'ngrok-skip-browser-warning': 'true'},
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true && data['data'] != null) {
          return data['data'];
        }
      }
      
      return null;
    } catch (e) {
      print('❌ Error fetching menu: $e');
      return null;
    }
  }

  /// Kiểm tra xem có menu cho ngày và bữa ăn không
  static Future<bool> hasMenuAvailable({
    required String date,
    required String mealType,
  }) async {
    final menu = await getAvailableMenu(date: date, mealType: mealType);
    return menu != null && menu.availableItemsCount > 0;
  }

  /// Validate các sản phẩm trong giỏ hàng có trong menu không
  /// 
  /// Returns Map với:
  /// - valid: true/false
  /// - invalidProducts: List các sản phẩm không có trong menu
  /// - message: Thông báo lỗi nếu có
  static Future<Map<String, dynamic>> validateCartWithMenu({
    required String date,
    required String mealType,
    required List<String> productIds,
  }) async {
    try {
      final menu = await getAvailableMenu(date: date, mealType: mealType);
      
      if (menu == null) {
        return {
          'valid': false,
          'message': 'Không có menu cho ${mealType == 'breakfast' ? 'bữa sáng' : 'bữa trưa'} ngày $date',
        };
      }

      // Lấy danh sách product IDs có trong menu và available
      final availableProductIds = menu.items
          .where((item) => item.isAvailable)
          .map((item) => item.product.id)
          .where((id) => id != null && id.isNotEmpty)
          .toSet();

      print('📋 Available products in menu: $availableProductIds');
      print('🛒 Cart products: $productIds');

      // Kiểm tra từng sản phẩm trong cart
      final invalidProducts = <String>[];
      for (final productId in productIds) {
        if (!availableProductIds.contains(productId)) {
          invalidProducts.add(productId);
        }
      }

      if (invalidProducts.isNotEmpty) {
        return {
          'valid': false,
          'invalidProducts': invalidProducts,
          'message': 'Một số món trong giỏ hàng không có trong menu ngày $date',
        };
      }

      return {
        'valid': true,
        'message': 'Tất cả món đều có trong menu',
      };
    } catch (e) {
      print('❌ Error validating cart: $e');
      return {
        'valid': false,
        'message': 'Lỗi kiểm tra menu: $e',
      };
    }
  }

  /// Lấy menu cho hôm nay (cả breakfast và lunch)
  static Future<Map<String, DailyMenu?>> getTodayMenus() async {
    final today = DateTime.now();
    return await getMenusForDate(today);
  }

  /// Lấy menu cho ngày cụ thể (cả breakfast và lunch)
  static Future<Map<String, DailyMenu?>> getMenusForDate(DateTime date) async {
    final dateStr = '${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
    
    final breakfastMenu = await getAvailableMenu(date: dateStr, mealType: 'breakfast');
    final lunchMenu = await getAvailableMenu(date: dateStr, mealType: 'lunch');
    
    return {
      'breakfast': breakfastMenu,
      'lunch': lunchMenu,
    };
  }

  /// Lấy products từ menu hôm nay
  static Future<Map<String, List<Product>>> getTodayMenuProducts() async {
    final menus = await getTodayMenus();
    
    return {
      'breakfast': menus['breakfast']?.getProducts() ?? [],
      'lunch': menus['lunch']?.getProducts() ?? [],
    };
  }
}
