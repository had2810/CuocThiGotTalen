import 'package:flutter/material.dart';

class Product {
  final String? id;
  final String title;
  final String description;
  final String? image; // Ảnh đầu tiên (để tương thích code cũ)
  final List<String>? images; // Danh sách tất cả ảnh
  final String? review;
  final String? seller;
  final double price;
  final double? originalPrice; // Giá gốc trước khi giảm
  final int? discount; // % giảm giá (0-100)
  final List<Color>? colors;
  final String? category;
  final double? rate;
  int quantity;
  final int? soldCount; // Số lượng đã bán

  Product({
    this.id,
    required this.title,
    this.review,
    required this.description,
    this.image,
    this.images,
    required this.price,
    this.originalPrice,
    this.discount,
    this.colors,
    this.seller,
    this.category,
    this.rate,
    this.quantity = 1,
    this.soldCount,
  });
  
  // Helper: Check if product has discount
  bool get hasDiscount => discount != null && discount! > 0;

  // Chuyển từ JSON (từ API) sang Product object
  factory Product.fromJson(Map<String, dynamic> json) {
    // Parse images array
    List<String>? imagesList;
    if (json['images'] != null && json['images'] is List) {
      imagesList = (json['images'] as List).map((e) => e.toString()).toList();
    }
    
    // Lấy ảnh đầu tiên làm image chính
    String? mainImage;
    if (imagesList != null && imagesList.isNotEmpty) {
      mainImage = imagesList[0];
    } else if (json['image'] != null) {
      mainImage = json['image'];
    }
    
    return Product(
      id: json['id'] ?? json['_id'],
      title: json['title'] ?? json['name'] ?? '',
      description: json['description'] ?? '',
      image: mainImage,
      images: imagesList,
      price: (json['price'] ?? 0).toDouble(),
      originalPrice: json['originalPrice'] != null ? (json['originalPrice']).toDouble() : null,
      discount: json['discount'] != null ? (json['discount'] as num).toInt() : null,
      seller: json['seller'],
      colors: json['colors'] != null 
          ? (json['colors'] as List).map((color) => _parseColor(color)).toList()
          : null,
      category: json['category'] is String 
          ? json['category']
          : json['category']?['name'] ?? json['category']?['title'],
      review: json['review'],
      rate: json['rate'] != null ? (json['rate']).toDouble() : null,
      quantity: json['quantity'] ?? 1,
      soldCount: json['soldCount'] ?? json['sold_count'] ?? 0,
    );
  }

  // Chuyển từ Product object sang JSON (để gửi lên API)
  Map<String, dynamic> toJson() {
    return {
      if (id != null) 'id': id,
      'name': title,
      'description': description,
      if (images != null && images!.isNotEmpty) 'images': images
      else if (image != null) 'images': [image],
      'price': price,
      if (seller != null) 'seller': seller,
      if (category != null) 'category': category,
      'quantity': quantity,
    };
  }

  // Helper function để parse color từ string
  static Color _parseColor(dynamic color) {
    if (color is Color) return color;
    if (color is String) {
      // Parse hex color hoặc tên màu
      switch (color.toLowerCase()) {
        case 'black':
          return Colors.black;
        case 'white':
          return Colors.white;
        case 'red':
          return Colors.red;
        case 'blue':
          return Colors.blue;
        case 'green':
          return Colors.green;
        case 'orange':
          return Colors.orange;
        default:
          return Colors.grey;
      }
    }
    return Colors.grey;
  }
}

final List<Product> Shoes = [
  Product(
    title: "Wireless Headphones",
    description:
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeqweqqewqewqewqeqweqweqweqweqweqeqewq..",
    image: "images/slider3.png",
    price: 120,
    seller: "Tariqul Islam",
    colors: [Colors.black, Colors.blue, Colors.orange],
    category: "Electronics",
    review: "(320 Reviews)",
    rate: 4.0,
    quantity: 1,
  ),
  Product(
    title: "Wireless Headphones",
    description:
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor...",
    image: "images/slider.png",
    price: 120,
    seller: "Tariqul Islam",
    colors: [Colors.black, Colors.blue, Colors.orange],
    category: "Shoes",
    review: "(320 Reviews)",
    rate: 4.0,
    quantity: 1,
  ),
  Product(
    title: "Wireless Headphones",
    description:
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor...",
    image: "images/slider2.png",
    price: 120,
    seller: "Tariqul Islam",
    colors: [Colors.black, Colors.blue, Colors.orange],
    category: "Beauty",
    review: "(320 Reviews)",
    rate: 4.0,
    quantity: 1,
  ),
];

final List<Product> all = [
  Product(
    title: "Smart Watch",
    description:
        "A stylish smart watch with various health tracking features...",
    image: "images/logo2.png",
    price: 150,
    seller: "John Doe",
    colors: [Colors.black, Colors.white, Colors.red],
    category: "Electronics",
    review: "(280 Reviews)",
    rate: 4.5,
    quantity: 1,
  ),
  Product(
    title: "Bluetooth Speaker",
    description:
        "A powerful Bluetooth speaker with deep bass and clear sound...",
    image: "images/logo3.png",
    price: 80,
    seller: "Jane Smith",
    colors: [Colors.black, Colors.blue, Colors.green],
    category: "Electronics",
    review: "(150 Reviews)",
    rate: 4.2,
    quantity: 1,
  ),
];
