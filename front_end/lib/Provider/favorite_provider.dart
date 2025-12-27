import 'package:do_an_lap_trinh_mobile/models/product.dart';
import 'package:do_an_lap_trinh_mobile/services/favorite_service.dart';
import 'package:do_an_lap_trinh_mobile/Provider/user_provider.dart';
import 'package:flutter/material.dart';

class FavoriteProvider extends ChangeNotifier {
  final FavoriteService _favoriteService = FavoriteService();
  final UserProvider? _userProvider;
  
  List<Product> _favorites = [];
  Map<String, bool> _favoriteStatus = {}; // Cache favorite status
  bool _isLoading = false;
  String? _userId;
  
  List<Product> get favorites => _favorites;
  bool get isLoading => _isLoading;
  String? get userId => _userId;

  FavoriteProvider([this._userProvider]) {
    // Tự động load userId từ UserProvider nếu có
    _initUserId();
  }

  /// Init userId từ UserProvider
  void _initUserId() async {
    // Đợi một chút để UserProvider load xong
    await Future.delayed(Duration(milliseconds: 100));
    
    if (_userProvider != null && _userProvider.userId != null) {
      print('🔄 Auto-loading userId from UserProvider: ${_userProvider.userId}');
      setUserId(_userProvider.userId);
    } else {
      print('⚠️ UserProvider or userId not available at init');
    }
  }

  /// Update khi UserProvider thay đổi
  void update(UserProvider? userProvider) {
    if (userProvider != null && userProvider.userId != null && userProvider.userId != _userId) {
      print('🔄 UserProvider updated, setting new userId');
      setUserId(userProvider.userId);
    }
  }

  /// Set userId để sử dụng cho API calls
  void setUserId(String? userId) {
    _userId = userId;
    if (userId != null) {
      print('✅ UserId set for favorites: $userId');
      loadFavorites();
    } else {
      print('⚠️ UserId cleared for favorites');
      _favorites = [];
      _favoriteStatus = {};
      notifyListeners();
    }
  }

  /// Load danh sách favorites từ API
  Future<void> loadFavorites() async {
    if (_userId == null) {
      _favorites = [];
      notifyListeners();
      return;
    }

    _isLoading = true;
    notifyListeners();

    try {
      _favorites = await _favoriteService.getFavorites(_userId!);
      // Cache favorite status
      for (var product in _favorites) {
        if (product.id != null) {
          _favoriteStatus[product.id!] = true;
        }
      }
    } catch (e) {
      print('Error loading favorites: $e');
      _favorites = [];
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Toggle favorite (thêm/xóa)
  Future<void> toggleFavorite(Product product) async {
    print('🔄 Toggle favorite called for product: ${product.id}');
    
    if (_userId == null) {
      print('❌ No userId available for favorite operation');
      return;
    }

    if (product.id == null) {
      print('❌ Product ID is null');
      return;
    }

    print('📤 Sending toggle request with userId: $_userId');

    try {
      final result = await _favoriteService.toggleFavorite(_userId!, product.id!);
      
      print('📥 Toggle response: $result');
      
      if (result['success'] == true) {
        final isFavorite = result['isFavorite'] ?? false;
        _favoriteStatus[product.id!] = isFavorite;

        if (isFavorite) {
          // Thêm vào danh sách nếu chưa có
          if (!_favorites.any((p) => p.id == product.id)) {
            _favorites.add(product);
            print('✅ Added to favorites list');
          }
        } else {
          // Xóa khỏi danh sách
          _favorites.removeWhere((p) => p.id == product.id);
          print('✅ Removed from favorites list');
        }
        
        notifyListeners();
      } else {
        print('❌ Toggle failed: ${result['message'] ?? 'Unknown error'}');
      }
    } catch (e) {
      print('❌ Error toggling favorite: $e');
      // Fallback: toggle local state nếu API fail
      final currentStatus = _favoriteStatus[product.id!] ?? false;
      _favoriteStatus[product.id!] = !currentStatus;
      
      if (!currentStatus) {
        _favorites.add(product);
      } else {
        _favorites.removeWhere((p) => p.id == product.id);
      }
      notifyListeners();
    }
  }

  /// Kiểm tra xem product có được favorite không
  bool isExist(Product product) {
    if (product.id == null) return false;
    return _favoriteStatus[product.id!] ?? false;
  }

  /// Kiểm tra favorite status từ API (nếu chưa có trong cache)
  Future<bool> checkFavoriteStatus(String productId) async {
    if (_userId == null) return false;
    
    if (_favoriteStatus.containsKey(productId)) {
      return _favoriteStatus[productId] ?? false;
    }

    try {
      final isFavorite = await _favoriteService.checkFavorite(_userId!, productId);
      _favoriteStatus[productId] = isFavorite;
      return isFavorite;
    } catch (e) {
      print('Error checking favorite status: $e');
      return false;
    }
  }
}