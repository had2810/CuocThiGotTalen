class Order {
  final String id;
  final String orderCode;
  final String userId;
  final List<OrderItem> items;
  final double subtotal; // Tổng trước giảm giá
  final String? couponCode; // Mã giảm giá
  final double couponDiscount; // Số tiền giảm từ coupon
  final int pointsUsed; // Số điểm đã dùng
  final double pointsDiscount; // Số tiền giảm từ điểm
  final double totalAmount; // Tổng cuối cùng
  final String? qrCodeUrl; // QR Code URL from Cloudinary
  final String paymentMethod;
  final String paymentStatus;
  final String orderStatus;
  final DateTime createdAt;
  final DateTime? paidAt;
  final DateTime? deliveredAt;

  Order({
    required this.id,
    required this.orderCode,
    required this.userId,
    required this.items,
    required this.subtotal,
    this.couponCode,
    this.couponDiscount = 0,
    this.pointsUsed = 0,
    this.pointsDiscount = 0,
    required this.totalAmount,
    this.qrCodeUrl,
    required this.paymentMethod,
    required this.paymentStatus,
    required this.orderStatus,
    required this.createdAt,
    this.paidAt,
    this.deliveredAt,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: json['_id'] ?? '',
      orderCode: json['orderCode'] ?? '',
      userId: json['userId'] is String ? json['userId'] : json['userId']?['_id'] ?? '',
      items: (json['items'] as List<dynamic>? ?? [])
          .map((item) => OrderItem.fromJson(item))
          .toList(),
      subtotal: (json['subtotal'] ?? json['totalAmount'] ?? 0).toDouble(),
      couponCode: json['couponCode'],
      couponDiscount: (json['couponDiscount'] ?? 0).toDouble(),
      pointsUsed: json['pointsUsed'] ?? 0,
      pointsDiscount: (json['pointsDiscount'] ?? 0).toDouble(),
      totalAmount: (json['totalAmount'] ?? 0).toDouble(),
      qrCodeUrl: json['qrCodeUrl'],
      paymentMethod: json['paymentMethod'] ?? 'COD',
      paymentStatus: json['paymentStatus'] ?? 'Pending',
      orderStatus: json['orderStatus'] ?? 'Pending',
      createdAt: DateTime.parse(json['createdAt'] ?? DateTime.now().toIso8601String()),
      paidAt: json['paidAt'] != null ? DateTime.parse(json['paidAt']) : null,
      deliveredAt: json['deliveredAt'] != null ? DateTime.parse(json['deliveredAt']) : null,
    );
  }
}

class OrderItem {
  final String productId;
  final String productName;
  final String? productImage;
  final double price;
  final int quantity;

  OrderItem({
    required this.productId,
    required this.productName,
    this.productImage,
    required this.price,
    required this.quantity,
  });

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    final product = json['productId'];
    return OrderItem(
      productId: product is String ? product : product?['_id'] ?? '',
      productName: product is Map ? product['name'] ?? 'Sản phẩm' : 'Sản phẩm',
      productImage: product is Map ? product['image'] : null,
      price: (json['price'] ?? 0).toDouble(),
      quantity: json['quantity'] ?? 1,
    );
  }
}
