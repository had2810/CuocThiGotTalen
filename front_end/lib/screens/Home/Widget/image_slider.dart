import 'package:flutter/material.dart';

import 'package:do_an_lap_trinh_mobile/models/banner.dart' as app_banner;

class ImageSlider extends StatelessWidget {
  final Function(int) onChange;
  final int currentSlide;
  final List<app_banner.Banner> banners;
  const ImageSlider({
    super.key,
    required this.currentSlide,
    required this.onChange,
    required this.banners,
  });

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        SizedBox(
          height: 220,
          width: double.infinity,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(15),
            child: PageView(
              scrollDirection: Axis.horizontal,
              allowImplicitScrolling: true,
              onPageChanged: onChange,
              physics: ClampingScrollPhysics(),
              children: banners.isNotEmpty
                  ? banners.map((banner) => Image.network(banner.image, fit: BoxFit.cover)).toList()
                  : [
                      Image.asset("images/slider.png", fit: BoxFit.cover),
                      Image.asset("images/slider2.png", fit: BoxFit.cover),
                      Image.asset("images/slider3.png", fit: BoxFit.cover),
                    ],
            ),
          ),
        ),
        Positioned.fill(
          bottom: 10,
          child: Align(
            alignment: Alignment.bottomCenter,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(
                5,
                (index) => AnimatedContainer(
                  duration: const Duration(microseconds: 300),
                  width: currentSlide == index ? 15 : 8,
                  height: 8,
                  margin: EdgeInsets.only(right: 3),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(10),
                    color:
                        currentSlide == index
                            ? Colors.black
                            : Colors.transparent,
                    border: Border.all(color: Colors.black),
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
