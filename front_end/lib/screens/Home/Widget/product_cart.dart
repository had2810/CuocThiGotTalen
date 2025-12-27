import 'package:do_an_lap_trinh_mobile/Provider/favorite_provider.dart';
import 'package:do_an_lap_trinh_mobile/Provider/user_provider.dart';
import 'package:do_an_lap_trinh_mobile/constants.dart';
import 'package:do_an_lap_trinh_mobile/models/product.dart';
import 'package:do_an_lap_trinh_mobile/screens/Detail/detail_screen.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

class ProductCard extends StatelessWidget {
  final Product product;
  final VoidCallback? onReturned;
  final bool showMenuBadge; // Hiển thị badge "Có trong menu hôm nay"
  
  const ProductCard({
    super.key, 
    required this.product, 
    this.onReturned,
    this.showMenuBadge = false,
  });

  @override
  Widget build(BuildContext context) {
    final favoriteProvider = Provider.of<FavoriteProvider>(context);
    final userProvider = Provider.of<UserProvider>(context, listen: false);
    return GestureDetector(
      onTap: () async {
        print('🔵 ProductCard tapped: ${product.title}');
        await Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => DetailScreen(product: product),
          ),
        );
        // Gọi callback khi quay lại
        print('🔙 Returned from detail, calling onReturned callback');
        if (onReturned != null) {
          print('✅ onReturned callback exists, calling it');
          onReturned!();
        } else {
          print('❌ onReturned callback is null');
        }
      },
      child: Stack(
        children: [
          Container(
            width: double.infinity,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              color: kcontentColor,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.08),
                  blurRadius: 8,
                  offset: Offset(0, 2),
                ),
              ],
              border: Border.all(
                color: showMenuBadge 
                    ? Colors.green.withOpacity(0.5) // Viền xanh nếu trong menu
                    : Colors.grey.withOpacity(0.15),
                width: showMenuBadge ? 2 : 1,
              ),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(height: 10),
                Center(
                  child: Hero(
                    tag: product.image ?? 'default_${product.title}',
                    child: product.image != null
                        ? (product.image!.startsWith('http')
                            ? Image.network(
                                product.image!,
                                width: 110,
                                height: 110,
                                fit: BoxFit.cover,
                                loadingBuilder: (context, child, loadingProgress) {
                                  if (loadingProgress == null) return child;
                                  return SizedBox(
                                    width: 110,
                                    height: 110,
                                    child: Center(
                                      child: CircularProgressIndicator(strokeWidth: 2),
                                    ),
                                  );
                                },
                                errorBuilder: (context, error, stackTrace) {
                                  return Icon(Icons.fastfood, size: 110, color: Colors.grey);
                                },
                              )
                            : Image.asset(
                                product.image!,
                                width: 110,
                                height: 110,
                                fit: BoxFit.cover,
                              ))
                        : Icon(Icons.fastfood, size: 110, color: Colors.grey),
                  ),
                ),
                SizedBox(height: 8),
                Padding(
                  padding: EdgeInsets.symmetric(horizontal: 10),
                  child: Text(
                    product.title,
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                SizedBox(height: 6),
                // Rating và Sold count
                Padding(
                  padding: EdgeInsets.symmetric(horizontal: 10),
                  child: Row(
                    children: [
                      Icon(Icons.star, color: Colors.amber, size: 13),
                      SizedBox(width: 2),
                      Text(
                        '${product.rate?.toStringAsFixed(1) ?? "0.0"}',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: Colors.black87,
                        ),
                      ),
                      SizedBox(width: 6),
                      Text(
                        '(${product.soldCount ?? 0})',
                        style: TextStyle(
                          fontSize: 10,
                          color: Colors.grey[600],
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(height: 4),
                Padding(
                  padding: EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  child: product.hasDiscount
                      ? Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Giá gốc (gạch ngang)
                            if (product.originalPrice != null)
                              Text(
                                "${product.originalPrice}đ",
                                style: TextStyle(
                                  fontWeight: FontWeight.w500,
                                  fontSize: 11,
                                  color: Colors.grey,
                                  decoration: TextDecoration.lineThrough,
                                ),
                              ),
                            // Giá sau giảm
                            Row(
                              children: [
                                Text(
                                  "${product.price}đ",
                                  style: TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 13,
                                    color: Colors.red,
                                  ),
                                ),
                                SizedBox(width: 5),
                                Container(
                                  padding: EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: Colors.red,
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                  child: Text(
                                    '-${product.discount}%',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontWeight: FontWeight.bold,
                                      fontSize: 10,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        )
                      : Text(
                          "${product.price}đ",
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 12,
                            color: Colors.red,
                          ),
                        ),
                ),
              ],
            ),
          ),
          // Badge "Menu hôm nay" (nếu showMenuBadge = true)
          if (showMenuBadge)
            Positioned(
              top: 8,
              left: 8,
              child: Container(
                padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: Colors.green,
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.2),
                      blurRadius: 4,
                      offset: Offset(0, 2),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.restaurant_menu, color: Colors.white, size: 12),
                    SizedBox(width: 4),
                    Text(
                      'Menu',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          // nút yêu thích
          Positioned(
            child: Align(
              alignment: Alignment.topRight,
              child: Container(
                height: 40,
                width: 40,
                decoration: BoxDecoration(
                  color: kprimaryColor,
                  borderRadius: BorderRadius.only(
                    topRight: Radius.circular(20),
                    bottomLeft: Radius.circular(10),
                  ),
                ),
                child: GestureDetector(
                  onTap: () async {
                    // Đảm bảo có userId trước khi toggle
                    if (favoriteProvider.userId == null && userProvider.userId != null) {
                      print('⚠️ Setting userId before toggle favorite');
                      favoriteProvider.setUserId(userProvider.userId);
                    }
                    await favoriteProvider.toggleFavorite(product);
                  },
                  child: Icon(
                    favoriteProvider.isExist(product)
                        ? Icons.favorite
                        : Icons.favorite_border,
                    color: Colors.white,
                    size: 22,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
