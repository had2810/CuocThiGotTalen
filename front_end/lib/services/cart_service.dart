import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/product.dart';

/// Service để quản lý Cart với local storage persistence
class CartService {
  static const String _cartKey = 'shopping_cart';
  static const String _cartTimestampKey = 'cart_timestamp';
  static const int _cartExpiryHours = 24; // Cart expires after 24 hours

  /// Load cart từ local storage
  static Future<List<Product>> loadCart() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final cartJson = prefs.getString(_cartKey);
      final timestampStr = prefs.getString(_cartTimestampKey);
      
      if (cartJson == null) {
        return [];
      }

      // Kiểm tra expiry
      if (timestampStr != null) {
        final timestamp = DateTime.parse(timestampStr);
        final now = DateTime.now();
        final diff = now.difference(timestamp).inHours;
        
        if (diff > _cartExpiryHours) {
          print('⏰ Cart expired (${diff}h old), clearing...');
          await clearCart();
          return [];
        }
      }

      final List<dynamic> cartList = jsonDecode(cartJson);
      final cart = cartList.map((item) => Product.fromJson(item)).toList();
      
      print('✅ Cart loaded from storage: ${cart.length} items');
      return cart;
    } catch (e) {
      print('❌ Error loading cart: $e');
      return [];
    }
  }

  /// Save cart to local storage
  static Future<bool> saveCart(List<Product> cart) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final cartJson = jsonEncode(cart.map((p) => p.toJson()).toList());
      final timestamp = DateTime.now().toIso8601String();
      
      await prefs.setString(_cartKey, cartJson);
      await prefs.setString(_cartTimestampKey, timestamp);
      
      print('💾 Cart saved: ${cart.length} items');
      return true;
    } catch (e) {
      print('❌ Error saving cart: $e');
      return false;
    }
  }

  /// Clear toàn bộ cart (sau khi thanh toán thành công)
  static Future<bool> clearCart() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_cartKey);
      await prefs.remove(_cartTimestampKey);
      
      print('🗑️ Cart cleared');
      return true;
    } catch (e) {
      print('❌ Error clearing cart: $e');
      return false;
    }
  }

  /// Add product to cart
  static Future<List<Product>> addToCart(List<Product> currentCart, Product product) async {
    // Tìm xem sản phẩm đã có trong giỏ chưa
    int existingIndex = currentCart.indexWhere((item) => item.id == product.id);
    
    if (existingIndex != -1) {
      // Nếu đã có, tăng số lượng
      currentCart[existingIndex].quantity += product.quantity;
      print('📦 Updated quantity for ${product.title}: ${currentCart[existingIndex].quantity}');
    } else {
      // Nếu chưa có, thêm mới
      currentCart.add(product);
      print('➕ Added ${product.title} to cart');
    }
    
    await saveCart(currentCart);
    return currentCart;
  }

  /// Remove item from cart by index
  static Future<List<Product>> removeItem(List<Product> currentCart, int index) async {
    if (index >= 0 && index < currentCart.length) {
      final removed = currentCart.removeAt(index);
      print('🗑️ Removed ${removed.title} from cart');
      await saveCart(currentCart);
    }
    return currentCart;
  }

  /// Update quantity of item in cart
  static Future<List<Product>> updateQuantity(
    List<Product> currentCart, 
    int index, 
    int newQuantity
  ) async {
    if (index >= 0 && index < currentCart.length) {
      if (newQuantity <= 0) {
        // Nếu quantity <= 0, xóa item
        return await removeItem(currentCart, index);
      }
      
      currentCart[index].quantity = newQuantity;
      print('🔄 Updated quantity for ${currentCart[index].title}: $newQuantity');
      await saveCart(currentCart);
    }
    return currentCart;
  }

  /// Increment quantity
  static Future<List<Product>> incrementQuantity(List<Product> currentCart, int index) async {
    if (index >= 0 && index < currentCart.length) {
      currentCart[index].quantity++;
      await saveCart(currentCart);
    }
    return currentCart;
  }

  /// Decrement quantity (minimum 1)
  static Future<List<Product>> decrementQuantity(List<Product> currentCart, int index) async {
    if (index >= 0 && index < currentCart.length) {
      if (currentCart[index].quantity > 1) {
        currentCart[index].quantity--;
        await saveCart(currentCart);
      } else {
        // Nếu quantity = 1, hỏi xác nhận xóa thay vì giảm xuống 0
        print('⚠️ Cannot decrement below 1, use removeItem instead');
      }
    }
    return currentCart;
  }

  /// Calculate total price
  static double calculateTotal(List<Product> cart) {
    double total = 0.0;
    for (Product product in cart) {
      total += product.price * product.quantity;
    }
    return total;
  }

  /// Get total items count
  static int getTotalItems(List<Product> cart) {
    int total = 0;
    for (Product product in cart) {
      total += product.quantity;
    }
    return total;
  }

  /// Validate cart với menu (trước khi checkout)
  /// Returns list of invalid product IDs
  static Future<List<String>> validateWithMenu({
    required List<Product> cart,
    required String date,
    required String mealType,
  }) async {
    // TODO: Implement validation with MenuService
    // For now, return empty list (all valid)
    return [];
  }

  /// Get cart summary
  static Map<String, dynamic> getCartSummary(List<Product> cart) {
    return {
      'itemCount': cart.length,
      'totalQuantity': getTotalItems(cart),
      'subtotal': calculateTotal(cart),
      'isEmpty': cart.isEmpty,
    };
  }

  /// Merge server cart with local cart (nếu có API sau này)
  static Future<List<Product>> mergeCarts({
    required List<Product> localCart,
    required List<Product> serverCart,
  }) async {
    final Map<String, Product> merged = {};
    
    // Add local cart items
    for (var product in localCart) {
      if (product.id != null) {
        merged[product.id!] = product;
      }
    }
    
    // Merge server cart items
    for (var product in serverCart) {
      if (product.id != null) {
        if (merged.containsKey(product.id!)) {
          // Nếu đã có, cộng dồn quantity
          merged[product.id!]!.quantity += product.quantity;
        } else {
          merged[product.id!] = product;
        }
      }
    }
    
    final mergedList = merged.values.toList();
    await saveCart(mergedList);
    
    print('🔄 Merged carts: ${mergedList.length} unique items');
    return mergedList;
  }
}
