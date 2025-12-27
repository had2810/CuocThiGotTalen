import 'package:do_an_lap_trinh_mobile/models/product.dart';
import 'package:flutter/material.dart';

class ItemsDetails extends StatelessWidget {
  final Product product;
  const ItemsDetails({super.key, required this.product});

  @override
  Widget build(BuildContext context) {
    final isLandscape = MediaQuery.of(context).orientation == Orientation.landscape;
    
    return Column(
      children: [
        Text(
          product.title,
          style: TextStyle(
            fontWeight: FontWeight.w800, 
            fontSize: isLandscape ? 18 : 25,
          ),
        ),

        const SizedBox(height: 8),

        Row(
          children: [
            Text(
              "${product.price}đ",
              style: TextStyle(
                fontWeight: FontWeight.w800,
                fontSize: isLandscape ? 18 : 25,
                color: Colors.red,
              ),
            ),
          ],
        ),

        const SizedBox(height: 8),

        Row(
          children: [
            Icon(
              Icons.shopping_bag_outlined,
              size: 18,
              color: Colors.grey[600],
            ),
            const SizedBox(width: 6),
            Text(
              'Đã bán ${product.soldCount ?? 0}',
              style: TextStyle(
                fontSize: 15,
                color: Colors.grey[700],
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      ],
    );
  }
}
