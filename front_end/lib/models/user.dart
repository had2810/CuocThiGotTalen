class User {
  final String id;
  final String email;
  final String? fullName;
  final String? avatarUrl;
  final String status;
  final Role role;
  final DateTime? createdAt;
  final int loyaltyPoints;

  User({
    required this.id,
    required this.email,
    this.fullName,
    this.avatarUrl,
    required this.status,
    required this.role,
    this.createdAt,
    this.loyaltyPoints = 0,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'] ?? json['_id'] ?? '',
      email: json['email'] ?? '',
      fullName: json['fullName'],
      avatarUrl: json['avatar_url'],
      status: json['status'] ?? 'active',
      role: Role.fromJson(json['role'] ?? {}),
      createdAt: json['createdAt'] != null 
          ? DateTime.parse(json['createdAt']) 
          : null,
      loyaltyPoints: json['loyaltyPoints'] ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'email': email,
      'fullName': fullName,
      'avatar_url': avatarUrl,
      'status': status,
      'role': role.toJson(),
      'createdAt': createdAt?.toIso8601String(),
      'loyaltyPoints': loyaltyPoints,
    };
  }
}

class Role {
  final String id;
  final String role;

  Role({
    required this.id,
    required this.role,
  });

  factory Role.fromJson(Map<String, dynamic> json) {
    return Role(
      id: json['_id'] ?? json['id'] ?? '',
      role: json['role'] ?? 'user',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'role': role,
    };
  }
}
