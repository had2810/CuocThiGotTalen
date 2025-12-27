class Category {
  final String? id;
  final String title;
  final String? image;
  final String? slug;
  final String? description;

  Category({
    this.id,
    required this.title,
    this.image,
    this.slug,
    this.description,
  });

  // Chuyển từ JSON (từ API) sang Category object
  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: json['id'] ?? json['_id'],
      title: json['title'] ?? json['name'] ?? '',
      image: json['image'] ?? json['image_url'],
      slug: json['slug'],
      description: json['description'],
    );
  }

  // Chuyển từ Category object sang JSON (để gửi lên API)
  Map<String, dynamic> toJson() {
    return {
      if (id != null) 'id': id,
      'name': title,
      if (image != null) 'image_url': image,
      if (slug != null) 'slug': slug,
      if (description != null) 'description': description,
    };
  }
}

final List<Category> categories = [
  Category(title: "Shoes", image: "images/logo3.png"),
  Category(title: "Beauty", image: "images/logo2.png"),
  Category(title: "women's\nFashion", image: "images/logo7.jpg"),
  Category(title: "man's\nFashion", image: "images/logo7.jpg"),
  Category(title: "man's\nShoes", image: "images/logo7.jpg"),
];
