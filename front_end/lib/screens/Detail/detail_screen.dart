import 'package:do_an_lap_trinh_mobile/Provider/cart_provider.dart';
import 'package:do_an_lap_trinh_mobile/constants.dart';
import 'package:do_an_lap_trinh_mobile/models/product.dart';
import 'package:do_an_lap_trinh_mobile/screens/Cart/cart_screen.dart';
import 'package:do_an_lap_trinh_mobile/screens/Detail/detail_app_bar.dart';
import 'package:do_an_lap_trinh_mobile/screens/Detail/image_slider.dart';
import 'package:do_an_lap_trinh_mobile/screens/Detail/items_details.dart';
import 'package:do_an_lap_trinh_mobile/screens/Detail/reviews_list_screen.dart';
import 'package:do_an_lap_trinh_mobile/screens/Home/Widget/addto_cart.dart';
import 'package:do_an_lap_trinh_mobile/services/product_service.dart';
import 'package:do_an_lap_trinh_mobile/services/review_service.dart';
import 'package:do_an_lap_trinh_mobile/services/recently_viewed_service.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

class DetailScreen extends StatefulWidget {
  final Product product;
  const DetailScreen({super.key, required this.product});

  @override
  State<DetailScreen> createState() => _DetailScreenState();
}

class _DetailScreenState extends State<DetailScreen> {
  int currentImage = 0;
  List<Product> _topRatedProducts = [];
  bool _isLoadingTopRated = false;
  Map<String, dynamic> _ratingData = {'avgRating': 0.0, 'count': 0};

  @override
  void initState() {
    super.initState();
    _loadTopRatedProducts();
    _loadRating();
    // Lưu vào lịch sử xem gần đây
    RecentlyViewedService.addProduct(widget.product);
  }

  Future<void> _loadTopRatedProducts() async {
    setState(() {
      _isLoadingTopRated = true;
    });

    try {
      final products = await ProductService().getTopRatedProducts(limit: 7);
      if (mounted) {
        setState(() {
          _topRatedProducts = products;
          _isLoadingTopRated = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoadingTopRated = false;
        });
      }
    }
  }

  Future<void> _loadRating() async {
    if (widget.product.id == null) return;

    try {
      final rating = await ReviewService.getAverageRating(widget.product.id!);
      if (mounted) {
        setState(() {
          _ratingData = rating;
        });
      }
    } catch (e) {
      // Ignore error
    }
  }

  @override
  Widget build(BuildContext context) {
    final cartProvider = Provider.of<CartProvider>(context);
    final cartItemCount = cartProvider.totalItems;
    final isLandscape = MediaQuery.of(context).orientation == Orientation.landscape;

    return Scaffold(
      backgroundColor: kcontentColor,
      //thêm vào giỏ hàng
      floatingActionButton: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (cartItemCount > 0)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Align(
                alignment: Alignment.centerLeft,
                child: Padding(
                  padding: const EdgeInsets.only(left: 30),
                  child: SizedBox(
                    width: isLandscape ? 50 : 65,
                    height: isLandscape ? 50 : 65,
                    child: FloatingActionButton(
                      onPressed: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (context) => const CartScreen()),
                        );
                      },
                      backgroundColor: Colors.orange,
                      heroTag: 'cartButton',
                      child: Stack(
                        clipBehavior: Clip.none,
                        children: [
                          Icon(Icons.shopping_cart, color: Colors.white, size: isLandscape ? 24 : 32),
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
                                  '$cartItemCount',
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
                  ),
                ),
              ),
            ),
          AddToCart(product: widget.product),
        ],
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      body: SafeArea(
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              /// Back button
              DetailAppBar(product: widget.product),

              /// Image slider
              MyImageSlider(
                images: widget.product.images ?? 
                        (widget.product.image != null ? [widget.product.image!] : ['images/slider.png']),
                onChange: (index) {
                  setState(() {
                    currentImage = index;
                  });
                },
              ),

              /// Image indicator dots
              SizedBox(height: isLandscape ? 10 : 20),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(
                  widget.product.images?.length ?? 
                  (widget.product.image != null ? 1 : 1),
                  (index) => AnimatedContainer(
                    duration: const Duration(
                      milliseconds: 300,
                    ), // Sửa từ microseconds -> milliseconds
                    width: currentImage == index ? 15 : 8,
                    height: 8,
                    margin: EdgeInsets.only(right: 3),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(10),
                      color:
                          currentImage == index
                              ? Colors.black
                              : Colors.transparent,
                      border: Border.all(color: Colors.black),
                    ),
                  ),
                ),
              ),

              /// Nội dung
              // Product info section
              Container(
                width: double.infinity,
                decoration: const BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.only(
                    topRight: Radius.circular(40),
                    topLeft: Radius.circular(40),
                  ),
                ),
                padding: EdgeInsets.all(isLandscape ? 12 : 20),
                child: ItemsDetails(product: widget.product),
              ),

              SizedBox(height: isLandscape ? 4 : 8),

              // Rating & Reviews button
              Container(
                color: Colors.white,
                padding: EdgeInsets.symmetric(horizontal: isLandscape ? 12 : 20, vertical: isLandscape ? 8 : 12),
                child: InkWell(
                  onTap: () async {
                    await Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (context) => ReviewsListScreen(product: widget.product),
                      ),
                    );
                    // Reload rating và top rated products sau khi quay lại từ reviews screen
                    _loadRating();
                    _loadTopRatedProducts();
                  },
                  child: Row(
                    children: [
                      const Icon(Icons.star, color: Colors.amber, size: 20),
                      const SizedBox(width: 8),
                      Text(
                        '${_ratingData['avgRating'].toStringAsFixed(1)} | ${_ratingData['count']} đánh giá',
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                          color: Colors.blue,
                        ),
                      ),
                      const Spacer(),
                      Icon(Icons.arrow_forward_ios, size: 16, color: Colors.grey[600]),
                    ],
                  ),
                ),
              ),

              SizedBox(height: isLandscape ? 4 : 8),

              // Description section
              Container(
                color: Colors.white,
                width: double.infinity,
                padding: EdgeInsets.all(isLandscape ? 12 : 20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.product.description,
                      style: const TextStyle(
                        fontSize: 14,
                        height: 1.5,
                        color: Colors.black87,
                      ),
                    ),
                  ],
                ),
              ),

              SizedBox(height: isLandscape ? 4 : 8),

              // Món phải thử section
              Container(
                color: Colors.white,
                width: double.infinity,
                padding: EdgeInsets.all(isLandscape ? 12 : 20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Text(
                          'Món phải thử',
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const Spacer(),
                        Icon(Icons.arrow_forward_ios, size: 16, color: Colors.grey[400]),
                      ],
                    ),
                    const SizedBox(height: 16),
                    _isLoadingTopRated
                        ? const Center(child: CircularProgressIndicator())
                        : SizedBox(
                            height: isLandscape ? 180 : 240,
                            child: ListView.builder(
                              scrollDirection: Axis.horizontal,
                              physics: const BouncingScrollPhysics(),
                              itemCount: _topRatedProducts.length,
                              padding: const EdgeInsets.only(right: 20),
                              itemBuilder: (context, index) {
                                final product = _topRatedProducts[index];
                                return GestureDetector(
                                  onTap: () {
                                    Navigator.pushReplacement(
                                      context,
                                      MaterialPageRoute(
                                        builder: (context) => DetailScreen(product: product),
                                      ),
                                    );
                                  },
                                  child: Container(
                                    width: 140,
                                    margin: const EdgeInsets.only(right: 15),
                                    decoration: BoxDecoration(
                                      color: Colors.white,
                                      borderRadius: BorderRadius.circular(12),
                                      border: Border.all(
                                        color: Colors.grey.withOpacity(0.2),
                                        width: 1,
                                      ),
                                      boxShadow: [
                                        BoxShadow(
                                          color: Colors.black.withOpacity(0.05),
                                          blurRadius: 4,
                                          offset: const Offset(0, 2),
                                        ),
                                      ],
                                    ),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        // Product image
                                        Container(
                                          height: isLandscape ? 90 : 130,
                                          decoration: BoxDecoration(
                                            borderRadius: const BorderRadius.only(
                                              topLeft: Radius.circular(12),
                                              topRight: Radius.circular(12),
                                            ),
                                            image: DecorationImage(
                                              image: NetworkImage(product.image ?? ''),
                                              fit: BoxFit.cover,
                                            ),
                                          ),
                                        ),
                                        SizedBox(height: isLandscape ? 4 : 8),
                                        // Product info
                                        Expanded(
                                          child: Padding(
                                            padding: const EdgeInsets.symmetric(horizontal: 8),
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              mainAxisSize: MainAxisSize.min,
                                              children: [
                                                // Product name
                                                Text(
                                                  product.title,
                                                  maxLines: isLandscape ? 1 : 2,
                                                  overflow: TextOverflow.ellipsis,
                                                  style: const TextStyle(
                                                    fontSize: 13,
                                                    fontWeight: FontWeight.w600,
                                                  ),
                                                ),
                                                const SizedBox(height: 4),
                                                // Rating and sold count
                                                Row(
                                                  children: [
                                                    const Icon(Icons.star, color: Colors.amber, size: 14),
                                                    const SizedBox(width: 3),
                                                    Text(
                                                      product.rate?.toStringAsFixed(1) ?? '0.0',
                                                      style: const TextStyle(
                                                        fontSize: 12,
                                                        fontWeight: FontWeight.w600,
                                                      ),
                                                    ),
                                                    const SizedBox(width: 8),
                                                    Text(
                                                      '(${product.soldCount ?? 0})',
                                                      style: TextStyle(
                                                        fontSize: 11,
                                                        color: Colors.grey[600],
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                                const SizedBox(height: 4),
                                                // Price
                                                Text(
                                                  '${product.price}đ',
                                                  style: const TextStyle(
                                                    fontSize: 14,
                                                    fontWeight: FontWeight.bold,
                                                    color: Colors.red,
                                                  ),
                                                ),
                                              ],
                                            ),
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
              ),

              const SizedBox(height: 100),
            ],
          ),
        ),
      ),
    );
  }
}