import 'package:do_an_lap_trinh_mobile/Provider/cart_provider.dart';
import 'package:do_an_lap_trinh_mobile/Provider/favorite_provider.dart';
import 'package:do_an_lap_trinh_mobile/Provider/user_provider.dart';
import 'package:do_an_lap_trinh_mobile/screens/Detail/detail_screen.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

class Favorite extends StatefulWidget {
  final VoidCallback? onNavigateToCart;
  const Favorite({super.key, this.onNavigateToCart});

  @override
  State<Favorite> createState() => _FavoriteState();
}

class _FavoriteState extends State<Favorite> with SingleTickerProviderStateMixin {
  AnimationController? _animationController;
  Animation<double>? _scaleAnimation;
  Animation<Offset>? _positionAnimation;
  bool _isAnimating = false;
  int _animatingIndex = -1;

  @override
  void initState() {
    super.initState();
    // Setup animation
    _animationController = AnimationController(
      duration: const Duration(milliseconds: 2000),
      vsync: this,
    );

    _scaleAnimation = Tween<double>(begin: 1.0, end: 0.3).animate(
      CurvedAnimation(parent: _animationController!, curve: Curves.easeInOut),
    );

    _positionAnimation = Tween<Offset>(
      begin: Offset.zero,
      end: const Offset(2, 5), // Bay xuống floating button
    ).animate(
      CurvedAnimation(parent: _animationController!, curve: Curves.easeInOut),
    );

    _animationController!.addStatusListener((status) {
      if (status == AnimationStatus.completed) {
        setState(() {
          _isAnimating = false;
          _animatingIndex = -1;
        });
        _animationController!.reset();
      }
    });

    // Load favorites khi mở màn hình
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final favoriteProvider = Provider.of<FavoriteProvider>(context, listen: false);
      final userProvider = Provider.of<UserProvider>(context, listen: false);
      
      // Đảm bảo FavoriteProvider có userId
      if (favoriteProvider.userId == null && userProvider.userId != null) {
        print('⚠️ FavoriteProvider missing userId, setting from UserProvider');
        favoriteProvider.setUserId(userProvider.userId);
      }
      
      favoriteProvider.loadFavorites();
    });
  }

  @override
  void dispose() {
    _animationController?.dispose();
    super.dispose();
  }

  void _playAnimation(CartProvider provider, dynamic product, int index) {
    if (_animationController == null) return;
    
    setState(() {
      _isAnimating = true;
      _animatingIndex = index;
    });
    
    provider.toggleFavorite(product);
    _animationController!.forward();
  }

  @override
  Widget build(BuildContext context) {
    final provider = Provider.of<FavoriteProvider>(context);
    final finalList = provider.favorites;
    final isLoading = provider.isLoading;
    final cartProvider = Provider.of<CartProvider>(context);

    return Scaffold(
      backgroundColor: Colors.grey[50],
      appBar: AppBar(
        title: const Text(
          "Yêu thích",
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        centerTitle: true,
        backgroundColor: Colors.white,
        elevation: 0,
      ),
      floatingActionButton: cartProvider.totalItems > 0
          ? SizedBox(
              width: 65,
              height: 65,
              child: FloatingActionButton(
                onPressed: () {
                  if (widget.onNavigateToCart != null) {
                    widget.onNavigateToCart!();
                  }
                },
                backgroundColor: Colors.orange,
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    const Icon(Icons.shopping_cart, color: Colors.white, size: 32),
                    Positioned(
                      right: -15,
                      top: -15,
                      child: Container(
                        padding: const EdgeInsets.all(5),
                        decoration: BoxDecoration(
                          color: Colors.red,
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 2),
                        ),
                        constraints: const BoxConstraints(
                          minWidth: 22,
                          minHeight: 22,
                        ),
                        child: Center(
                          child: Text(
                            '${cartProvider.totalItems}',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            )
          : null,
      body: isLoading
          ? const Center(
              child: CircularProgressIndicator(
                color: Colors.orange,
              ),
            )
          : finalList.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 140,
                        height: 140,
                        decoration: BoxDecoration(
                          color: Colors.orange.shade50,
                          shape: BoxShape.circle,
                        ),
                        child: Icon(
                          Icons.favorite_border,
                          size: 80,
                          color: Colors.orange.shade400,
                        ),
                      ),
                      const SizedBox(height: 30),
                      const Text(
                        "Yêu HUTECH từ những món ăn ngon!",
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                          color: Colors.black87,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 40),
                        child: Text(
                          "Món ngon hấp dẫn chiêm trọn trái tim! Thả tim ngay để lưu món ăn bạn yêu nhé.",
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 14,
                            color: Colors.grey.shade600,
                            height: 1.6,
                          ),
                        ),
                      ),
                    ],
                  ),
                )
              : Column(
                children: [
                  // Header với số lượng món yêu thích
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 15),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      boxShadow: [
                        BoxShadow(
                          color: Colors.grey.shade200,
                          blurRadius: 5,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.favorite, color: Colors.orange.shade700, size: 22),
                        const SizedBox(width: 8),
                        Text(
                          '${finalList.length} món ăn yêu thích',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                            color: Colors.grey[800],
                          ),
                        ),
                      ],
                    ),
                  ),
                  Expanded(
                    child: ListView.builder(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      itemCount: finalList.length,
                      itemBuilder: (context, index) {
                        final favoriteItems = finalList[index];
                        return GestureDetector(
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (context) => DetailScreen(product: favoriteItems),
                              ),
                            );
                          },
                          child: Container(
                            margin: const EdgeInsets.symmetric(horizontal: 15, vertical: 8),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(16),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.grey.shade200,
                                  blurRadius: 8,
                                  offset: const Offset(0, 3),
                                ),
                              ],
                            ),
                            child: Stack(
                              children: [
                                Padding(
                                  padding: const EdgeInsets.all(15),
                                  child: Row(
                                    children: [
                                      // Product Image
                                      Container(
                                        height: 90,
                                        width: 90,
                                        decoration: BoxDecoration(
                                          color: Colors.orange.shade50,
                                          borderRadius: BorderRadius.circular(12),
                                        ),
                                        child: ClipRRect(
                                          borderRadius: BorderRadius.circular(12),
                                          child: favoriteItems.image != null
                                              ? (favoriteItems.image!.startsWith('http')
                                                  ? Image.network(
                                                      favoriteItems.image!,
                                                      fit: BoxFit.cover,
                                                      errorBuilder: (context, error, stackTrace) {
                                                        return Icon(
                                                          Icons.fastfood,
                                                          color: Colors.orange.shade300,
                                                          size: 45,
                                                        );
                                                      },
                                                    )
                                                  : Image.asset(
                                                      favoriteItems.image!,
                                                      fit: BoxFit.cover,
                                                      errorBuilder: (context, error, stackTrace) {
                                                        return Icon(
                                                          Icons.fastfood,
                                                          color: Colors.orange.shade300,
                                                          size: 45,
                                                        );
                                                      },
                                                    ))
                                              : Icon(
                                                  Icons.fastfood,
                                                  size: 45,
                                                  color: Colors.orange.shade300,
                                                ),
                                        ),
                                      ),
                                      const SizedBox(width: 15),
                                      // Product Info
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              favoriteItems.title,
                                              style: const TextStyle(
                                                fontWeight: FontWeight.bold,
                                                fontSize: 16,
                                                color: Colors.black87,
                                              ),
                                              maxLines: 2,
                                              overflow: TextOverflow.ellipsis,
                                            ),
                                            const SizedBox(height: 6),
                                            Row(
                                              children: [
                                                Icon(
                                                  Icons.category_outlined,
                                                  size: 16,
                                                  color: Colors.grey.shade500,
                                                ),
                                                const SizedBox(width: 4),
                                                Text(
                                                  favoriteItems.category ?? 'Chưa phân loại',
                                                  style: TextStyle(
                                                    fontSize: 13,
                                                    color: Colors.grey.shade600,
                                                  ),
                                                ),
                                              ],
                                            ),
                                            const SizedBox(height: 8),
                                            Row(
                                              children: [
                                                Container(
                                                  padding: const EdgeInsets.symmetric(
                                                    horizontal: 10,
                                                    vertical: 5,
                                                  ),
                                                  decoration: BoxDecoration(
                                                    gradient: LinearGradient(
                                                      colors: [
                                                        Colors.orange.shade600,
                                                        Colors.orange.shade800,
                                                      ],
                                                    ),
                                                    borderRadius: BorderRadius.circular(8),
                                                  ),
                                                  child: Text(
                                                    "${favoriteItems.price.toStringAsFixed(0)} VNĐ",
                                                    style: const TextStyle(
                                                      fontWeight: FontWeight.bold,
                                                      fontSize: 14,
                                                      color: Colors.white,
                                                    ),
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ],
                                        ),
                                      ),
                                      const SizedBox(width: 100), // Space for buttons
                                    ],
                                  ),
                                ),
                                // Action buttons (Add to cart & Delete)
                                Positioned(
                                  top: 8,
                                  right: 8,
                                  child: Row(
                                    children: [
                                      // Add to cart button with animation
                                      _isAnimating && _animatingIndex == index
                                          ? AnimatedBuilder(
                                              animation: _animationController!,
                                              builder: (context, child) {
                                                return Transform.translate(
                                                  offset: Offset(
                                                    _positionAnimation!.value.dx * 100,
                                                    _positionAnimation!.value.dy * 100,
                                                  ),
                                                  child: Transform.scale(
                                                    scale: _scaleAnimation!.value,
                                                    child: Container(
                                                      width: 40,
                                                      height: 40,
                                                      decoration: BoxDecoration(
                                                        color: Colors.orange.shade700,
                                                        shape: BoxShape.circle,
                                                      ),
                                                      child: const Icon(
                                                        Icons.shopping_cart,
                                                        color: Colors.white,
                                                        size: 20,
                                                      ),
                                                    ),
                                                  ),
                                                );
                                              },
                                            )
                                          : Container(
                                              decoration: BoxDecoration(
                                                color: Colors.orange.shade50,
                                                shape: BoxShape.circle,
                                              ),
                                              child: IconButton(
                                                onPressed: () {
                                                  final cartProvider = Provider.of<CartProvider>(
                                                    context,
                                                    listen: false,
                                                  );
                                                  _playAnimation(cartProvider, favoriteItems, index);
                                                },
                                                icon: Icon(
                                                  Icons.shopping_cart_outlined,
                                                  color: Colors.orange.shade700,
                                                  size: 22,
                                                ),
                                                tooltip: 'Thêm vào giỏ hàng',
                                              ),
                                            ),
                                      const SizedBox(width: 4),
                                      // Delete button
                                      Container(
                                        decoration: BoxDecoration(
                                          color: Colors.red.shade50,
                                          shape: BoxShape.circle,
                                        ),
                                        child: IconButton(
                                          onPressed: () async {
                                            final provider = Provider.of<FavoriteProvider>(
                                              context,
                                              listen: false,
                                            );
                                            await provider.toggleFavorite(favoriteItems);
                                          },
                                          icon: Icon(
                                            Icons.delete_outline,
                                            color: Colors.red.shade600,
                                            size: 22,
                                          ),
                                          tooltip: 'Xóa khỏi yêu thích',
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ],
              ),
    );
  }
}
