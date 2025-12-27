import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'dart:io';
import 'package:do_an_lap_trinh_mobile/services/review_service.dart';
import 'package:do_an_lap_trinh_mobile/models/product.dart';
import 'package:do_an_lap_trinh_mobile/services/cloudinary_service.dart';

class WriteReviewScreen extends StatefulWidget {
  final Product product;
  final String userId;

  const WriteReviewScreen({
    super.key,
    required this.product,
    required this.userId,
  });

  @override
  State<WriteReviewScreen> createState() => _WriteReviewScreenState();
}

class _WriteReviewScreenState extends State<WriteReviewScreen> {
  // Xoá ảnh đã chọn khỏi danh sách
  void _removeImage(int index) {
    setState(() {
      _selectedImages.removeAt(index);
    });
  }

  final TextEditingController _reviewController = TextEditingController();
  final ImagePicker _picker = ImagePicker();
  double _rating = 5.0;
  List<File> _selectedImages = [];
  bool _isSubmitting = false;

  Future<void> _pickImages() async {
    try {
      final List<XFile> images = await _picker.pickMultiImage(
        imageQuality: 70,
      );
      if (images.isNotEmpty) {
        int available = 3 - _selectedImages.length;
        final addImages = images.take(available).map((x) => File(x.path)).toList();
        setState(() {
          _selectedImages.addAll(addImages);
        });
      }
    } catch (e) {
      // ignore
    }
  }

  Future<void> _submitReview() async {
    setState(() {
      _isSubmitting = true;
    });
    try {
      // Upload từng ảnh lên Cloudinary với preset reviewImage
      List<String> imageUrls = [];
      for (final file in _selectedImages) {
        final url = await CloudinaryService.uploadImage(
          file,
          preset: CloudinaryService.uploadPresetReviewImage,
        );
        if (url != null) imageUrls.add(url);
      }
      // Gửi đánh giá lên server
      await ReviewService.createReview(
        userId: widget.userId,
        productId: widget.product.id ?? '',
        orderId: '', // Nếu có orderId thì truyền vào
        rating: _rating.toInt(),
        comment: _reviewController.text,
        images: imageUrls,
      );
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Gửi đánh giá thành công!')),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Gửi đánh giá thất bại: $e')),
      );
    } finally {
      setState(() {
        _isSubmitting = false;
      });
    }
  }

  @override
  void dispose() {
    _reviewController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    print('DEBUG: build toàn bộ màn hình');
    return Scaffold(
      appBar: AppBar(
        title: const Text('Viết đánh giá'),
        backgroundColor: Colors.orange,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Product info
            Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: Image.network(
                    widget.product.image ?? '',
                    width: 60,
                    height: 60,
                    fit: BoxFit.cover,
                    errorBuilder: (context, error, stackTrace) {
                      return Container(
                        width: 60,
                        height: 60,
                        color: Colors.grey[300],
                        child: const Icon(Icons.fastfood),
                      );
                    },
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.product.title,
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 16,
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                      Text(
                        '${widget.product.price}đ',
                        style: const TextStyle(
                          color: Colors.red,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),

            const SizedBox(height: 24),

            // Rating
            const Text(
              'Đánh giá của bạn',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(5, (index) {
                return IconButton(
                  icon: Icon(
                    index < _rating ? Icons.star : Icons.star_border,
                    color: Colors.amber,
                    size: 40,
                  ),
                  onPressed: () {
                    setState(() {
                      _rating = index + 1.0;
                    });
                  },
                );
              }),
            ),
            Center(
              child: Text(
                _rating == 5 ? 'Tuyệt vời!' : 
                _rating >= 4 ? 'Rất tốt' : 
                _rating >= 3 ? 'Bình thường' : 
                _rating >= 2 ? 'Tệ' : 'Rất tệ',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w600,
                  color: _rating >= 4 ? Colors.green : _rating >= 3 ? Colors.orange : Colors.red,
                ),
              ),
            ),

            // VÙNG CHỌN ẢNH ĐƯỢC ĐƯA LÊN NGAY SAU ĐÁNH GIÁ SAO
            const SizedBox(height: 24),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Thêm hình ảnh (tối đa 3)',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                ),
                const SizedBox(height: 12),
                Center(
                  child: Container(
                    padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 0),
                    decoration: BoxDecoration(
                      color: Color(0xFFFFF3E0),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: Colors.orange, width: 1.5),
                    ),
                    child: Builder(
                      builder: (context) {
                        if (_selectedImages.isEmpty) {
                          print('DEBUG: Hiển thị icon chọn ảnh lớn');
                          return GestureDetector(
                            onTap: _pickImages,
                            child: Container(
                              width: 110,
                              height: 110,
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(color: Colors.orange, width: 2),
                              ),
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: const [
                                  Icon(Icons.add_a_photo, color: Colors.orange, size: 48),
                                  SizedBox(height: 10),
                                  Text('Chọn ảnh', style: TextStyle(fontSize: 16, color: Colors.orange)),
                                ],
                              ),
                            ),
                          );
                        } else {
                          print('DEBUG: Hiển thị wrap ảnh + icon nhỏ');
                          return Wrap(
                            spacing: 10,
                            runSpacing: 10,
                            children: [
                              ..._selectedImages.map((file) => Stack(
                                children: [
                                  Container(
                                    width: 90,
                                    height: 90,
                                    child: ClipRRect(
                                      borderRadius: BorderRadius.circular(12),
                                      child: Image.file(
                                        file,
                                        fit: BoxFit.cover,
                                      ),
                                    ),
                                  ),
                                  Positioned(
                                    top: 2,
                                    right: 2,
                                    child: GestureDetector(
                                      onTap: () => _removeImage(_selectedImages.indexOf(file)),
                                      child: Container(
                                        decoration: BoxDecoration(
                                          color: Colors.black.withOpacity(0.6),
                                          shape: BoxShape.circle,
                                        ),
                                        child: const Icon(Icons.close, color: Colors.white, size: 18),
                                      ),
                                    ),
                                  ),
                                ],
                              )),
                              if (_selectedImages.length < 3)
                                GestureDetector(
                                  onTap: _pickImages,
                                  child: Container(
                                    width: 90,
                                    height: 90,
                                    decoration: BoxDecoration(
                                      color: Colors.white,
                                      borderRadius: BorderRadius.circular(12),
                                      border: Border.all(color: Colors.orange, width: 2),
                                    ),
                                    child: Column(
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: const [
                                        Icon(Icons.add_a_photo, color: Colors.orange, size: 38),
                                        SizedBox(height: 8),
                                        Text('Chọn ảnh', style: TextStyle(fontSize: 14, color: Colors.orange)),
                                      ],
                                    ),
                                  ),
                                ),
                            ],
                          );
                        }
                      },
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),

            // Review text
            const Text(
              'Nhận xét',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _reviewController,
              maxLines: 5,
              decoration: InputDecoration(
                hintText: 'Chia sẻ trải nghiệm của bạn về sản phẩm...',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                filled: true,
                fillColor: Colors.grey[100],
              ),
            ),

            const SizedBox(height: 32),
            // Nút gửi đánh giá
            SizedBox(
              width: double.infinity,
              height: 50,
              child: ElevatedButton(
                onPressed: _isSubmitting ? null : _submitReview,
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.orange,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
                child: _isSubmitting
                    ? const SizedBox(
                        width: 24,
                        height: 24,
                        child: CircularProgressIndicator(
                          color: Colors.white,
                          strokeWidth: 2,
                        ),
                      )
                    : const Text(
                        'Gửi đánh giá',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: Colors.white,
                        ),
                      ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
