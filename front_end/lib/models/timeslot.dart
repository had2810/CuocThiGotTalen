class TimeSlot {
  final String id;
  final String name;
  final String mealType; // 'breakfast' or 'lunch'
  final String startTime; // Format: "HH:mm"
  final String endTime; // Format: "HH:mm"
  final String orderWindowStart; // Format: "HH:mm"
  final String orderWindowEnd; // Format: "HH:mm"
  final int capacity;
  final bool isActive;
  final DateTime createdAt;
  final DateTime updatedAt;

  TimeSlot({
    required this.id,
    required this.name,
    required this.mealType,
    required this.startTime,
    required this.endTime,
    required this.orderWindowStart,
    required this.orderWindowEnd,
    required this.capacity,
    required this.isActive,
    required this.createdAt,
    required this.updatedAt,
  });

  // Factory constructor để parse từ JSON (backend response)
  factory TimeSlot.fromJson(Map<String, dynamic> json) {
    return TimeSlot(
      id: json['id'] ?? json['_id'] ?? '',
      name: json['name'] ?? '',
      mealType: json['mealType'] ?? 'lunch',
      startTime: json['startTime'] ?? '',
      endTime: json['endTime'] ?? '',
      orderWindowStart: json['orderWindowStart'] ?? '00:00',
      orderWindowEnd: json['orderWindowEnd'] ?? '23:59',
      capacity: json['capacity'] ?? 0,
      isActive: json['isActive'] ?? true,
      createdAt: json['createdAt'] != null 
          ? DateTime.parse(json['createdAt']) 
          : DateTime.now(),
      updatedAt: json['updatedAt'] != null 
          ? DateTime.parse(json['updatedAt']) 
          : DateTime.now(),
    );
  }

  // Convert to JSON (để gửi lên backend nếu cần)
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'mealType': mealType,
      'startTime': startTime,
      'endTime': endTime,
      'orderWindowStart': orderWindowStart,
      'orderWindowEnd': orderWindowEnd,
      'capacity': capacity,
      'isActive': isActive,
      'createdAt': createdAt.toIso8601String(),
      'updatedAt': updatedAt.toIso8601String(),
    };
  }

  // Helper: Display label (giống backend virtual)
  String get label => '$name ($startTime - $endTime)';

  // Helper: Mô tả khung giờ đặt hàng
  String get orderWindowInfo {
    return '⏰ Khung giờ đặt $name: $orderWindowStart - $orderWindowEnd';
  }

  // Helper: Lấy tên bữa ăn tiếng Việt
  String get mealTypeName {
    switch (mealType) {
      case 'breakfast':
        return 'Bữa sáng';
      case 'lunch':
        return 'Bữa trưa';
      default:
        return 'Không xác định';
    }
  }

  // Helper: Icon cho mealType
  String get mealTypeIcon {
    switch (mealType) {
      case 'breakfast':
        return '🌅'; // Sunrise
      case 'lunch':
        return '🍽️'; // Plate
      default:
        return '🍴';
    }
  }

  // Helper: Kiểm tra slot có capacity giới hạn không
  bool get hasCapacityLimit => capacity > 0;

  // Copy with method (để clone object với một vài thay đổi)
  TimeSlot copyWith({
    String? id,
    String? name,
    String? mealType,
    String? startTime,
    String? endTime,
    String? orderWindowStart,
    String? orderWindowEnd,
    int? capacity,
    bool? isActive,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return TimeSlot(
      id: id ?? this.id,
      name: name ?? this.name,
      mealType: mealType ?? this.mealType,
      startTime: startTime ?? this.startTime,
      endTime: endTime ?? this.endTime,
      orderWindowStart: orderWindowStart ?? this.orderWindowStart,
      orderWindowEnd: orderWindowEnd ?? this.orderWindowEnd,
      capacity: capacity ?? this.capacity,
      isActive: isActive ?? this.isActive,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  @override
  String toString() {
    return 'TimeSlot{id: $id, name: $name, mealType: $mealType, time: $startTime-$endTime}';
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is TimeSlot && other.id == id;
  }

  @override
  int get hashCode => id.hashCode;
}
