import 'product.dart';

/// Model cho Menu hàng ngày
class DailyMenu {
  final String id;
  final DateTime date;
  final String mealType; // 'breakfast' hoặc 'lunch'
  final List<MenuItem> items;
  final String status; // 'draft', 'published', 'archived'
  final String? note;
  final DateTime createdAt;
  final DateTime updatedAt;

  DailyMenu({
    required this.id,
    required this.date,
    required this.mealType,
    required this.items,
    required this.status,
    this.note,
    required this.createdAt,
    required this.updatedAt,
  });

  factory DailyMenu.fromJson(Map<String, dynamic> json) {
    return DailyMenu(
      id: json['_id'] ?? json['id'] ?? '',
      date: DateTime.parse(json['date']),
      mealType: json['mealType'] ?? 'breakfast',
      items: (json['items'] as List<dynamic>? ?? [])
          .map((item) => MenuItem.fromJson(item))
          .toList(),
      status: json['status'] ?? 'draft',
      note: json['note'],
      createdAt: json['createdAt'] != null 
          ? DateTime.parse(json['createdAt'])
          : DateTime.now(),
      updatedAt: json['updatedAt'] != null 
          ? DateTime.parse(json['updatedAt'])
          : DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'date': date.toIso8601String(),
      'mealType': mealType,
      'items': items.map((item) => item.toJson()).toList(),
      'status': status,
      'note': note,
      'createdAt': createdAt.toIso8601String(),
      'updatedAt': updatedAt.toIso8601String(),
    };
  }

  /// Lấy tên bữa ăn hiển thị
  String getMealTypeName() {
    return mealType == 'breakfast' ? 'Sáng' : 'Trưa';
  }

  /// Kiểm tra menu có published không
  bool get isPublished => status == 'published';

  /// Lấy danh sách products từ menu items
  List<Product> getProducts() {
    return items
        .where((item) => item.isAvailable)
        .map((item) => item.product)
        .toList();
  }

  /// Lấy số lượng món available
  int get availableItemsCount => items.where((item) => item.isAvailable).length;
}

/// Model cho món ăn trong menu
class MenuItem {
  final Product product; // Product đã được populate từ backend
  final double? specialPrice; // Giá đặc biệt (null = dùng giá gốc)
  final bool isAvailable; // Còn hàng không

  MenuItem({
    required this.product,
    this.specialPrice,
    this.isAvailable = true,
  });

  factory MenuItem.fromJson(Map<String, dynamic> json) {
    // Backend trả về productId đã populate
    final productData = json['productId'];
    
    return MenuItem(
      product: Product.fromJson(productData is Map<String, dynamic> 
          ? productData 
          : {'_id': productData, 'name': 'Unknown'}),
      specialPrice: json['specialPrice']?.toDouble(),
      isAvailable: json['isAvailable'] ?? true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'productId': product.id,
      'specialPrice': specialPrice,
      'isAvailable': isAvailable,
    };
  }

  /// Lấy giá hiệu lực (special price nếu có, không thì giá gốc)
  double getEffectivePrice() {
    return specialPrice ?? product.price;
  }

  /// Kiểm tra có giá đặc biệt không
  bool get hasSpecialPrice => specialPrice != null && specialPrice! < product.price;

  /// Tính % giảm giá
  double? getDiscountPercent() {
    if (!hasSpecialPrice || specialPrice == null) return null;
    return ((product.price - specialPrice!) / product.price * 100);
  }
}
