class Order {
  final String? id;
  final String userId;
  final String? userName;
  final List<OrderItem> items;
  final double subtotal; // Tổng trước giảm giá
  final String? couponCode; // Mã giảm giá
  final double couponDiscount; // Số tiền giảm từ coupon
  final int pointsUsed; // Số điểm đã dùng
  final double pointsDiscount; // Số tiền giảm từ điểm
  final double totalAmount; // Tổng cuối cùng
  final String status; // pending, processing, completed, cancelled
  final String paymentMethod;
  final String? paymentStatus;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  Order({
    this.id,
    required this.userId,
    this.userName,
    required this.items,
    required this.subtotal,
    this.couponCode,
    this.couponDiscount = 0,
    this.pointsUsed = 0,
    this.pointsDiscount = 0,
    required this.totalAmount,
    this.status = 'pending',
    this.paymentMethod = 'MoMo',
    this.paymentStatus,
    this.createdAt,
    this.updatedAt,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    List<OrderItem> orderItems = [];
    if (json['items'] != null) {
      orderItems = (json['items'] as List)
          .map((item) => OrderItem.fromJson(item))
          .toList();
    }

    return Order(
      id: json['_id'] ?? json['id'],
      userId: json['userId'] ?? json['user']?['_id'] ?? '',
      userName: json['user']?['name'] ?? json['userName'],
      items: orderItems,
      subtotal: (json['subtotal'] ?? json['totalAmount'] ?? 0).toDouble(),
      couponCode: json['couponCode'],
      couponDiscount: (json['couponDiscount'] ?? 0).toDouble(),
      pointsUsed: json['pointsUsed'] ?? 0,
      pointsDiscount: (json['pointsDiscount'] ?? 0).toDouble(),
      totalAmount: (json['totalAmount'] ?? 0).toDouble(),
      status: json['status'] ?? 'pending',
      paymentMethod: json['paymentMethod'] ?? 'MoMo',
      paymentStatus: json['paymentStatus'],
      createdAt: json['createdAt'] != null 
          ? DateTime.parse(json['createdAt']) 
          : null,
      updatedAt: json['updatedAt'] != null 
          ? DateTime.parse(json['updatedAt']) 
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      if (id != null) 'id': id,
      'userId': userId,
      'items': items.map((item) => item.toJson()).toList(),
      'subtotal': subtotal,
      if (couponCode != null) 'couponCode': couponCode,
      'couponDiscount': couponDiscount,
      'pointsUsed': pointsUsed,
      'pointsDiscount': pointsDiscount,
      'totalAmount': totalAmount,
      'status': status,
      'paymentMethod': paymentMethod,
      if (paymentStatus != null) 'paymentStatus': paymentStatus,
    };
  }
}

class OrderItem {
  final String productId;
  final String? productName;
  final String? productImage;
  final int quantity;
  final double price;

  OrderItem({
    required this.productId,
    this.productName,
    this.productImage,
    required this.quantity,
    required this.price,
  });

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    String? image;
    if (json['productImage'] != null) {
      image = json['productImage'];
    } else if (json['product']?['images'] != null && 
               (json['product']?['images'] as List).isNotEmpty) {
      image = json['product']?['images'][0];
    }

    return OrderItem(
      productId: json['productId'] ?? json['product']?['_id'] ?? '',
      productName: json['productName'] ?? json['product']?['name'],
      productImage: image,
      quantity: json['quantity'] ?? 1,
      price: (json['price'] ?? 0).toDouble(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'productId': productId,
      if (productName != null) 'productName': productName,
      if (productImage != null) 'productImage': productImage,
      'quantity': quantity,
      'price': price,
    };
  }
}
