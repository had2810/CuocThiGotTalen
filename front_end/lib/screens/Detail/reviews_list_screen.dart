import 'package:do_an_lap_trinh_mobile/constants.dart';
import 'package:do_an_lap_trinh_mobile/models/product.dart';
import 'package:do_an_lap_trinh_mobile/screens/Detail/review_screen.dart';
import 'package:do_an_lap_trinh_mobile/services/review_service.dart';
import 'package:do_an_lap_trinh_mobile/Provider/user_provider.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

class ReviewsListScreen extends StatefulWidget {
  final Product product;

  const ReviewsListScreen({super.key, required this.product});

  @override
  State<ReviewsListScreen> createState() => _ReviewsListScreenState();
}

class _ReviewsListScreenState extends State<ReviewsListScreen> {
  List<dynamic> _reviews = [];
  bool _isLoadingReviews = false;
  Map<String, dynamic> _ratingData = {'avgRating': 0.0, 'count': 0};
  List<dynamic> _reviewableOrders = [];

  @override
  void initState() {
    super.initState();
    _loadReviews();
    _loadReviewableOrders();
  }

  Future<void> _loadReviews() async {
    if (widget.product.id == null) return;

    setState(() {
      _isLoadingReviews = true;
    });

    try {
      final reviews = await ReviewService.getProductReviews(widget.product.id!);
      final rating = await ReviewService.getAverageRating(widget.product.id!);

      if (mounted) {
        setState(() {
          _reviews = reviews;
          _ratingData = rating;
          _isLoadingReviews = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoadingReviews = false;
        });
      }
    }
  }

  Future<void> _loadReviewableOrders() async {
    if (widget.product.id == null) return;

    try {
      final userProvider = Provider.of<UserProvider>(context, listen: false);
      final userId = userProvider.userId;
      
      print('🔍 Loading reviewable orders with userId: $userId');
      
      final orders = await ReviewService.getReviewableOrders(widget.product.id!, userId);
      if (mounted) {
        setState(() {
          _reviewableOrders = orders;
        });
        print('✅ Loaded ${orders.length} reviewable orders');
      }
    } catch (e) {
      print('❌ Error loading reviewable orders: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    // Calculate rating breakdown
    Map<int, int> ratingCounts = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0};
    for (var review in _reviews) {
      int rating = review['rating'] ?? 0;
      if (rating >= 1 && rating <= 5) {
        ratingCounts[rating] = (ratingCounts[rating] ?? 0) + 1;
      }
    }

    return Scaffold(
      backgroundColor: kcontentColor,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Colors.black),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Text(
          'Đánh giá và bình luận',
          style: TextStyle(color: Colors.black, fontWeight: FontWeight.bold),
        ),
        centerTitle: true,
      ),
      body: _isLoadingReviews
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Rating summary with breakdown
                  Container(
                    margin: const EdgeInsets.all(16),
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(15),
                      border: Border.all(color: Colors.grey[200]!),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Left side - Overall rating
                        Column(
                          children: [
                            Text(
                              _ratingData['avgRating'].toStringAsFixed(1),
                              style: const TextStyle(
                                fontSize: 48,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            Row(
                              children: List.generate(5, (index) {
                                return Icon(
                                  index < _ratingData['avgRating'].round()
                                      ? Icons.star
                                      : Icons.star_border,
                                  color: Colors.amber,
                                  size: 20,
                                );
                              }),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${_ratingData['count']} đánh giá',
                              style: TextStyle(
                                color: Colors.grey[600],
                                fontSize: 13,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(width: 24),
                        // Right side - Rating breakdown
                        Expanded(
                          child: Column(
                            children: [
                              for (int star = 5; star >= 1; star--)
                                Padding(
                                  padding: const EdgeInsets.only(bottom: 8),
                                  child: Row(
                                    children: [
                                      Text(
                                        '$star',
                                        style: const TextStyle(fontSize: 13),
                                      ),
                                      const Icon(Icons.star,
                                          color: Colors.amber, size: 14),
                                      const SizedBox(width: 8),
                                      Expanded(
                                        child: ClipRRect(
                                          borderRadius: BorderRadius.circular(4),
                                          child: LinearProgressIndicator(
                                            value: _ratingData['count'] > 0
                                                ? (ratingCounts[star] ?? 0) /
                                                    _ratingData['count']
                                                : 0,
                                            backgroundColor: Colors.grey[200],
                                            valueColor:
                                                AlwaysStoppedAnimation<Color>(
                                              star == 5
                                                  ? Colors.amber
                                                  : Colors.amber.withOpacity(0.7),
                                            ),
                                            minHeight: 8,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      SizedBox(
                                        width: 30,
                                        child: Text(
                                          '${ratingCounts[star]}',
                                          style: const TextStyle(fontSize: 13),
                                          textAlign: TextAlign.right,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),

                  // Filter buttons
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          _buildFilterButton('Đề xuất', true),
                          const SizedBox(width: 8),
                          _buildFilterButton('Kèm bình luận', false),
                          const SizedBox(width: 8),
                          _buildFilterButton('Kèm hình ảnh', false),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),

                  // Write review button
                  if (_reviewableOrders.isNotEmpty)
                    Container(
                      margin: const EdgeInsets.symmetric(horizontal: 16),
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: () async {
                          String selectedOrderId;
                          if (_reviewableOrders.length == 1) {
                            selectedOrderId = _reviewableOrders[0]['_id'];
                          } else {
                            final result = await showDialog<String>(
                              context: context,
                              builder: (context) => AlertDialog(
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(20),
                                ),
                                title: Row(
                                  children: [
                                    Icon(Icons.receipt_long, color: kprimaryColor, size: 28),
                                    SizedBox(width: 12),
                                    Text(
                                      'Chọn đơn hàng',
                                      style: TextStyle(
                                        fontSize: 20,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ],
                                ),
                                contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 20),
                                content: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: _reviewableOrders.map<Widget>((order) {
                                    final deliveredDate = order['deliveredAt'] != null
                                        ? DateTime.parse(order['deliveredAt']).toLocal()
                                        : null;
                                    final dateString = deliveredDate != null
                                        ? '${deliveredDate.day}/${deliveredDate.month}/${deliveredDate.year} ${deliveredDate.hour}:${deliveredDate.minute.toString().padLeft(2, '0')}'
                                        : '';
                                    
                                    return Container(
                                      margin: EdgeInsets.only(bottom: 12),
                                      decoration: BoxDecoration(
                                        border: Border.all(color: Colors.grey[300]!),
                                        borderRadius: BorderRadius.circular(12),
                                        color: Colors.white,
                                      ),
                                      child: ListTile(
                                        contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                                        leading: Container(
                                          width: 50,
                                          height: 50,
                                          decoration: BoxDecoration(
                                            color: kprimaryColor.withOpacity(0.1),
                                            borderRadius: BorderRadius.circular(10),
                                          ),
                                          child: Icon(
                                            Icons.shopping_bag,
                                            color: kprimaryColor,
                                            size: 28,
                                          ),
                                        ),
                                        title: Text(
                                          'Đơn hàng',
                                          style: TextStyle(
                                            fontSize: 13,
                                            color: Colors.grey[600],
                                          ),
                                        ),
                                        subtitle: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              order['orderCode'],
                                              style: TextStyle(
                                                fontSize: 15,
                                                fontWeight: FontWeight.bold,
                                                color: Colors.black87,
                                              ),
                                              overflow: TextOverflow.ellipsis,
                                              maxLines: 1,
                                            ),
                                            if (dateString.isNotEmpty) ...[
                                              SizedBox(height: 4),
                                              Text(
                                                'Đã giao: ${deliveredDate?.day}/${deliveredDate?.month}/${deliveredDate?.year}\nLúc ${deliveredDate?.hour}:${deliveredDate?.minute.toString().padLeft(2, '0')}',
                                                style: TextStyle(
                                                  fontSize: 11,
                                                  color: Colors.grey[600],
                                                  height: 1.3,
                                                ),
                                              ),
                                            ],
                                          ],
                                        ),
                                        trailing: Icon(
                                          Icons.arrow_forward_ios,
                                          size: 16,
                                          color: Colors.grey[400],
                                        ),
                                        onTap: () => Navigator.pop(context, order['_id']),
                                      ),
                                    );
                                  }).toList(),
                                ),
                              ),
                            );
                            if (result == null) return;
                            selectedOrderId = result;
                          }

                          final success = await Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (context) => ReviewScreen(
                                productId: widget.product.id!,
                                orderId: selectedOrderId,
                              ),
                            ),
                          );

                          if (success == true) {
                            _loadReviews();
                            _loadReviewableOrders();
                          }
                        },
                        icon: const Icon(Icons.edit_note, color: Colors.white),
                        label: const Text('Viết đánh giá',
                            style: TextStyle(color: Colors.white)),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: kprimaryColor,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                        ),
                      ),
                    ),
                  const SizedBox(height: 20),

                  // Hint khi chưa có order để đánh giá
                  if (_reviewableOrders.isEmpty && !_isLoadingReviews)
                    Container(
                      margin: const EdgeInsets.symmetric(horizontal: 16),
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.blue.shade50,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: Colors.blue.shade200),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.info_outline, color: Colors.blue.shade700, size: 24),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              'Bạn cần mua và nhận hàng thành công mới có thể đánh giá sản phẩm này',
                              style: TextStyle(
                                color: Colors.blue.shade900,
                                fontSize: 14,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  if (_reviewableOrders.isEmpty && !_isLoadingReviews)
                    const SizedBox(height: 20),

                  // Reviews list
                  if (_reviews.isEmpty)
                    const Center(
                      child: Padding(
                        padding: EdgeInsets.all(32),
                        child: Text('Chưa có đánh giá nào'),
                      ),
                    )
                  else
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: Column(
                        children: _reviews
                            .map((review) => _buildReviewItem(review))
                            .toList(),
                      ),
                    ),
                  const SizedBox(height: 20),
                ],
              ),
            ),
    );
  }

  Widget _buildFilterButton(String label, bool isSelected) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
      decoration: BoxDecoration(
        color: isSelected ? Colors.amber : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: isSelected ? Colors.amber : Colors.grey[300]!,
          width: 1.5,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 14,
              fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
              color: isSelected ? Colors.white : Colors.black87,
            ),
          ),
          if (isSelected) ...[
            const SizedBox(width: 6),
            const Icon(Icons.keyboard_arrow_down, size: 18, color: Colors.white),
          ],
        ],
      ),
    );
  }

  Widget _buildReviewItem(Map<String, dynamic> review) {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 20,
                backgroundColor: Colors.grey[300],
                child: Text(
                  review['user']['fullName'][0].toUpperCase(),
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      review['user']['fullName'],
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 15,
                      ),
                    ),
                    Row(
                      children: [
                        ...List.generate(5, (index) {
                          return Icon(
                            index < review['rating']
                                ? Icons.star
                                : Icons.star_border,
                            color: Colors.amber,
                            size: 14,
                          );
                        }),
                        const SizedBox(width: 8),
                        Text(
                          '22:34 21/03/2024',
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey[600],
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (review['comment'] != null &&
              review['comment'].toString().isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Text(
                review['comment'],
                style: const TextStyle(
                  fontSize: 14,
                  color: Colors.black87,
                  height: 1.5,
                ),
              ),
            ),
        ],
      ),
    );
  }
}
