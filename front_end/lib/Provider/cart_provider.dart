import 'package:do_an_lap_trinh_mobile/models/product.dart';
import 'package:do_an_lap_trinh_mobile/services/cart_service.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

class CartProvider extends ChangeNotifier {
  List<Product> _cart = [];
  bool _isLoading = false;
  bool _isInitialized = false;

  List<Product> get cart => _cart;
  bool get isLoading => _isLoading;
  bool get isInitialized => _isInitialized;

  int get totalItems {
    return CartService.getTotalItems(_cart);
  }

  double totalPrice() {
    return CartService.calculateTotal(_cart);
  }

  Map<String, dynamic> get cartSummary {
    return CartService.getCartSummary(_cart);
  }

  /// Initialize cart from local storage
  Future<void> initCart() async {
    if (_isInitialized) return;
    
    _isLoading = true;
    notifyListeners();

    try {
      _cart = await CartService.loadCart();
      _isInitialized = true;
      print('✅ CartProvider initialized: ${_cart.length} items');
    } catch (e) {
      print('❌ Error initializing cart: $e');
      _cart = [];
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Add product to cart
  Future<void> toggleFavorite(Product product) async {
    _isLoading = true;
    notifyListeners();

    try {
      _cart = await CartService.addToCart(_cart, product);
      notifyListeners();
    } catch (e) {
      print('❌ Error adding to cart: $e');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Remove item from cart by index
  Future<void> removeItem(int index) async {
    _isLoading = true;
    notifyListeners();

    try {
      _cart = await CartService.removeItem(_cart, index);
      notifyListeners();
    } catch (e) {
      print('❌ Error removing item: $e');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Increment quantity
  Future<void> incrementQtn(int index) async {
    try {
      _cart = await CartService.incrementQuantity(_cart, index);
      notifyListeners();
    } catch (e) {
      print('❌ Error incrementing quantity: $e');
    }
  }

  /// Decrement quantity
  Future<void> decrementQtn(int index) async {
    try {
      _cart = await CartService.decrementQuantity(_cart, index);
      notifyListeners();
    } catch (e) {
      print('❌ Error decrementing quantity: $e');
    }
  }

  /// Update quantity directly
  Future<void> updateQuantity(int index, int newQuantity) async {
    _isLoading = true;
    notifyListeners();

    try {
      _cart = await CartService.updateQuantity(_cart, index, newQuantity);
      notifyListeners();
    } catch (e) {
      print('❌ Error updating quantity: $e');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Clear cart (sau khi thanh toán thành công)
  Future<void> clearCart() async {
    _isLoading = true;
    notifyListeners();

    try {
      await CartService.clearCart();
      _cart = [];
      print('🗑️ Cart cleared successfully');
      notifyListeners();
    } catch (e) {
      print('❌ Error clearing cart: $e');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Refresh cart from storage
  Future<void> refreshCart() async {
    _isLoading = true;
    notifyListeners();

    try {
      _cart = await CartService.loadCart();
      notifyListeners();
    } catch (e) {
      print('❌ Error refreshing cart: $e');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Validate cart with menu
  Future<List<String>> validateWithMenu({
    required String date,
    required String mealType,
  }) async {
    return await CartService.validateWithMenu(
      cart: _cart,
      date: date,
      mealType: mealType,
    );
  }

  static CartProvider of(BuildContext context, {bool listen = true}) {
    return Provider.of<CartProvider>(context, listen: listen);
  }
}
