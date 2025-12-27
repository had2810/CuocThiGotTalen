class Banner {
  final String? id;
  final String title;
  final String? description;
  final String image;
  final String? link;
  final int order;

  Banner({
    this.id,
    required this.title,
    this.description,
    required this.image,
    this.link,
    this.order = 0,
  });

  // Chuyển từ JSON (từ API) sang Banner object
  factory Banner.fromJson(Map<String, dynamic> json) {
    return Banner(
      id: json['id'] ?? json['_id'],
      title: json['title'] ?? '',
      description: json['description'],
      image: json['image'] ?? '',
      link: json['link'],
      order: json['order'] ?? 0,
    );
  }

  // Chuyển từ Banner object sang JSON (để gửi lên API)
  Map<String, dynamic> toJson() {
    return {
      if (id != null) 'id': id,
      'title': title,
      if (description != null) 'description': description,
      'image': image,
      if (link != null) 'link': link,
      'order': order,
    };
  }
}
