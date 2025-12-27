import 'package:flutter/material.dart';

class MyImageSlider extends StatelessWidget {
  final Function(int) onChange;
  final List<String> images;
  const MyImageSlider({super.key, required this.images, required this.onChange});

  @override
  Widget build(BuildContext context) {
    final isLandscape = MediaQuery.of(context).orientation == Orientation.landscape;
    final sliderHeight = isLandscape ? 150.0 : 250.0;
    
    if (images.isEmpty) {
      return SizedBox(
        height: sliderHeight,
        child: Center(
          child: Icon(Icons.fastfood, size: isLandscape ? 60 : 100, color: Colors.grey),
        ),
      );
    }

    return SizedBox(
      height: sliderHeight,
      child: PageView.builder(
        onPageChanged: onChange,
        itemCount: images.length,
        itemBuilder: (context, index) {
          final imageUrl = images[index];
          return Hero(
            tag: imageUrl, // Dùng url ảnh làm hero tag duy nhất
            child: imageUrl.startsWith('http')
                ? Image.network(
                    imageUrl,
                    fit: BoxFit.cover,
                    loadingBuilder: (context, child, loadingProgress) {
                      if (loadingProgress == null) return child;
                      return Center(child: CircularProgressIndicator());
                    },
                    errorBuilder: (context, error, stackTrace) {
                      return Center(
                        child: Icon(Icons.fastfood, size: 100, color: Colors.grey),
                      );
                    },
                  )
                : Image.asset(imageUrl, fit: BoxFit.cover),
          );
        },
      ),
    );
  }
}
