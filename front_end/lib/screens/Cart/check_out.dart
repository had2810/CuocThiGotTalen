  import 'package:http/http.dart' as http;
  import 'dart:convert';

  import 'package:do_an_lap_trinh_mobile/Provider/cart_provider.dart';
import 'package:do_an_lap_trinh_mobile/Provider/user_provider.dart';
import 'package:do_an_lap_trinh_mobile/services/order_service.dart';
import 'package:do_an_lap_trinh_mobile/services/payment_service.dart';
import 'package:do_an_lap_trinh_mobile/services/coupon_service.dart';
import 'package:do_an_lap_trinh_mobile/services/menu_service.dart';
import 'package:do_an_lap_trinh_mobile/screens/payment/payment_waiting_screen.dart';
import 'package:do_an_lap_trinh_mobile/constants.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:do_an_lap_trinh_mobile/services/api_config.dart';
import 'package:do_an_lap_trinh_mobile/models/timeslot.dart';

class Check0utBox extends StatefulWidget {
  const Check0utBox({super.key});

  @override
  State<Check0utBox> createState() => _Check0utBoxState();
}

class _Check0utBoxState extends State<Check0utBox> {
    // Biến lưu ngày và slot được chọn
    DateTime? _selectedDate;
    List<TimeSlot> _availableSlots = [];
    TimeSlot? _selectedSlot;
    bool _isLoadingSlots = false;
    String? _slotError;

    // Meal type selection
    String? _selectedMealType; // 'breakfast' or 'lunch'
    bool _hasMenuForSelectedMeal = false;
    bool _isCheckingMenu = false;
    String? _menuValidationMessage;

    // Loyalty points state
    int _availablePoints = 0;
    int _pointsToUse = 0;
    bool _isLoadingPoints = false;

    // Hàm chọn ngày
    Future<void> _pickDate() async {
      final now = DateTime.now();
      
      // Cho phép chọn hôm nay hoặc ngày mai
      // Backend sẽ validate dựa trên order window của slot
      final today = DateTime(now.year, now.month, now.day);
      final maxDate = today.add(const Duration(days: 1));
      
      final picked = await showDatePicker(
        context: context,
        initialDate: maxDate, // Default chọn ngày mai
        firstDate: today,     // Cho phép từ hôm nay
        lastDate: maxDate,    // Tối đa ngày mai
        helpText: 'Chọn ngày nhận đồ ăn',
        builder: (context, child) {
          return Theme(
            data: Theme.of(context).copyWith(
              colorScheme: ColorScheme.light(
                primary: kprimaryColor,
              ),
            ),
            child: child!,
          );
        },
      );
      
      if (picked != null) {
        setState(() {
          _selectedDate = picked;
          _selectedSlot = null;
          _slotError = null;
          _isLoadingSlots = true;
        });
        await _fetchSlotsForDate(picked);
      }
    }

    // Helper để lấy order window info từ slot
    String _getOrderWindowInfo(TimeSlot slot) {
      return slot.orderWindowInfo;
    }

    // Hàm lấy slot khả dụng từ API (lọc theo mealType)
    Future<void> _fetchSlotsForDate(DateTime date) async {
      try {
        // Chỉ fetch slots khi đã chọn mealType
        if (_selectedMealType == null) {
          setState(() {
            _availableSlots = [];
            _isLoadingSlots = false;
          });
          return;
        }
        
        // Gọi API backend lấy slot cho ngày đã chọn VÀ lọc theo mealType
        final dateStr = date.toIso8601String().substring(0,10);
        final apiUrl = '${ApiConfig.baseUrl}/time-slots/available/$dateStr?mealType=$_selectedMealType';
        final response = await http.get(
          Uri.parse(apiUrl),
          headers: {'ngrok-skip-browser-warning': 'true'},
        );
        
        if (response.statusCode == 200) {
          final responseData = jsonDecode(response.body);
          final slotsData = responseData['data'] as List<dynamic>? ?? [];
          
          setState(() {
            _availableSlots = slotsData
                .map((json) => TimeSlot.fromJson(json as Map<String, dynamic>))
                .toList();
            _isLoadingSlots = false;
          });
        } else {
          setState(() {
            _slotError = 'Không lấy được danh sách ca.';
            _isLoadingSlots = false;
          });
        }
      } catch (e) {
        setState(() {
          _slotError = 'Lỗi khi lấy ca: $e';
          _isLoadingSlots = false;
        });
      }
    }

    // Validate menu và cart khi chọn meal type
    Future<void> _validateMenuAndCart() async {
      if (_selectedDate == null || _selectedMealType == null) return;

      setState(() {
        _isCheckingMenu = true;
        _menuValidationMessage = null;
      });

      try {
        final dateStr = _selectedDate!.toIso8601String().substring(0, 10);
        final cartProvider = Provider.of<CartProvider>(context, listen: false);
        final productIds = cartProvider.cart
            .map((p) => p.id)
            .whereType<String>() // Filter out nulls
            .toList();

        // Validate cart với menu
        final validation = await MenuService.validateCartWithMenu(
          date: dateStr,
          mealType: _selectedMealType!,
          productIds: productIds,
        );

        setState(() {
          _hasMenuForSelectedMeal = validation['valid'] == true;
          _menuValidationMessage = validation['message'];
          _isCheckingMenu = false;
        });

        if (!_hasMenuForSelectedMeal) {
          // Hiển thị dialog cảnh báo
          if (mounted) {
            showDialog(
              context: context,
              builder: (context) => AlertDialog(
                title: const Text('⚠️ Không có menu'),
                content: Text(_menuValidationMessage ?? 'Không thể đặt món cho bữa ăn này'),
                actions: [
                  TextButton(
                    onPressed: () => Navigator.pop(context),
                    child: const Text('Đóng'),
                  ),
                ],
              ),
            );
          }
        }
      } catch (e) {
        setState(() {
          _hasMenuForSelectedMeal = false;
          _menuValidationMessage = 'Lỗi kiểm tra menu: $e';
          _isCheckingMenu = false;
        });
      }
    }

  bool _isProcessing = false;
  final TextEditingController _couponController = TextEditingController();
  
  // Coupon state
  bool _isCouponApplied = false;
  bool _isValidatingCoupon = false;
  String? _appliedCouponCode;
  double _discountAmount = 0.0;
  String? _couponMessage;

  @override
  void dispose() {
    _couponController.dispose();
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    _loadUserPoints();
  }

  // Load user loyalty points
  Future<void> _loadUserPoints() async {
    final userProvider = Provider.of<UserProvider>(context, listen: false);
    if (!userProvider.isLoggedIn || userProvider.userId == null) return;

    setState(() {
      _isLoadingPoints = true;
    });

    try {
      final apiUrl = '${ApiConfig.baseUrl}/users/${userProvider.userId}/loyalty-points';
      final response = await http.get(Uri.parse(apiUrl));
      
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        setState(() {
          _availablePoints = data['data']['loyaltyPoints'] ?? 0;
          _isLoadingPoints = false;
        });
      } else {
        setState(() {
          _isLoadingPoints = false;
        });
      }
    } catch (e) {
      print('Error loading points: $e');
      setState(() {
        _isLoadingPoints = false;
      });
    }
  }

  // Validate và apply coupon
  Future<void> _applyCoupon() async {
    final code = _couponController.text.trim();
    if (code.isEmpty) {
      setState(() {
        _couponMessage = 'Vui lòng nhập mã giảm giá';
      });
      return;
    }

    final cartProvider = CartProvider.of(context, listen: false);
    final userProvider = Provider.of<UserProvider>(context, listen: false);

    if (!userProvider.isLoggedIn || userProvider.userId == null) {
      setState(() {
        _couponMessage = 'Vui lòng đăng nhập để sử dụng mã giảm giá';
      });
      return;
    }

    setState(() {
      _isValidatingCoupon = true;
      _couponMessage = null;
    });

    try {
      final cartTotal = cartProvider.totalPrice();
      
      // Chuẩn bị cart items để validate
      final cartItems = cartProvider.cart.map((product) {
        return {
          'productId': product.id,
          'quantity': product.quantity,
          'price': product.price,
        };
      }).toList();

      final result = await CouponService.validateCoupon(
        code: code,
        userId: userProvider.userId!,
        cartTotal: cartTotal,
        cartItems: cartItems,
      );

      if (result['valid'] == true) {
        setState(() {
          _isCouponApplied = true;
          _appliedCouponCode = code.toUpperCase();
          _discountAmount = result['discount'] ?? 0.0;
          _couponMessage = result['message'] ?? 'Áp dụng mã thành công!';
        });
        
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('✅ ${result['message']}'),
            backgroundColor: Colors.green,
            duration: const Duration(seconds: 2),
          ),
        );
      } else {
        setState(() {
          _isCouponApplied = false;
          _appliedCouponCode = null;
          _discountAmount = 0.0;
          _couponMessage = result['message'] ?? 'Mã giảm giá không hợp lệ';
        });
        
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('❌ ${result['message']}'),
            backgroundColor: Colors.red,
            duration: const Duration(seconds: 3),
          ),
        );
      }
    } catch (e) {
      setState(() {
        _isCouponApplied = false;
        _couponMessage = 'Lỗi khi kiểm tra mã: $e';
      });
    } finally {
      setState(() {
        _isValidatingCoupon = false;
      });
    }
  }

  // Xóa coupon đã apply
  void _removeCoupon() {
    setState(() {
      _isCouponApplied = false;
      _appliedCouponCode = null;
      _discountAmount = 0.0;
      _couponMessage = null;
      _couponController.clear();
    });
  }

  Future<void> _handlePayment() async {
    if (_isProcessing) return;

    final cartProvider = CartProvider.of(context, listen: false);
    final userProvider = Provider.of<UserProvider>(context, listen: false);

    // Kiểm tra đăng nhập
    if (!userProvider.isLoggedIn || userProvider.userId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vui lòng đăng nhập để thanh toán'),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    // Kiểm tra giỏ hàng
    if (cartProvider.cart.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Giỏ hàng trống'),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    // Kiểm tra ngày và ca đã chọn
    if (_selectedDate == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vui lòng chọn ngày nhận hàng'),
          backgroundColor: Colors.red,
          duration: Duration(seconds: 2),
        ),
      );
      return;
    }

    if (_selectedMealType == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vui lòng chọn bữa ăn (sáng hoặc trưa)'),
          backgroundColor: Colors.red,
          duration: Duration(seconds: 2),
        ),
      );
      return;
    }

    if (!_hasMenuForSelectedMeal) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(_menuValidationMessage ?? 'Không có menu cho bữa ăn đã chọn'),
          backgroundColor: Colors.red,
          duration: Duration(seconds: 3),
        ),
      );
      return;
    }

    if (_selectedSlot == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vui lòng chọn ca nhận hàng'),
          backgroundColor: Colors.red,
          duration: Duration(seconds: 2),
        ),
      );
      return;
    }

    setState(() {
      _isProcessing = true;
    });

    try {
      // Chuẩn bị items từ giỏ hàng
      final items = cartProvider.cart.map((product) {
        return {
          'productId': product.id,
          'quantity': product.quantity,
          'price': product.price,
          'subtotal': product.price * product.quantity,
        };
      }).toList();

      final subtotal = cartProvider.totalPrice();
      final pointsDiscount = _pointsToUse.toDouble(); // 1 point = 1 VND
      final totalAmount = subtotal - _discountAmount - pointsDiscount;

      // Validate meal type đã chọn
      if (_selectedMealType == null) {
        throw Exception('Vui lòng chọn bữa ăn (sáng hoặc trưa)');
      }

      // Validate menu trước khi tạo order
      if (!_hasMenuForSelectedMeal) {
        throw Exception(_menuValidationMessage ?? 'Không có menu cho bữa ăn đã chọn');
      }

      // Bước 1: Tạo đơn hàng (với coupon, ngày nhận và ca)
      final orderResult = await OrderService.createOrder(
        userId: userProvider.userId!,
        items: items,
        totalAmount: totalAmount,
        pickupDate: _selectedDate!.toIso8601String().substring(0, 10),
        slotId: _selectedSlot!.id,
        mealType: _selectedMealType!,
        paymentMethod: 'MoMo',
        couponCode: _appliedCouponCode, // Truyền coupon code
        pointsToUse: _pointsToUse, // Truyền số điểm muốn dùng
      );

      if (!orderResult['success']) {
        throw Exception(orderResult['message'] ?? 'Tạo đơn hàng thất bại');
      }

      final orderId = orderResult['order']['id'];
      print('✅ Đơn hàng đã tạo: $orderId');

      // Bước 2: Tạo link thanh toán MoMo
      final paymentResult = await PaymentService.createMoMoPayment(
        orderId: orderId,
        amount: totalAmount,
      );

      if (!paymentResult['success']) {
        throw Exception(paymentResult['message'] ?? 'Tạo link thanh toán thất bại');
      }

      final payUrl = paymentResult['payUrl'];
      print('✅ Link thanh toán: $payUrl');

      // Bước 3: Mở app MoMo
      final opened = await PaymentService.openMoMoApp(payUrl);

      if (opened) {
        // Chuyển sang màn hình chờ (REPLACE không PUSH để tránh back về checkout)
        if (mounted) {
          final result = await Navigator.of(context).pushReplacement(
            MaterialPageRoute(
              builder: (context) => PaymentWaitingScreen(
                orderId: orderId,
                orderCode: orderResult['order']['orderCode'],
                totalAmount: totalAmount,
              ),
            ),
          );
          
          // Nếu thanh toán thành công, xóa giỏ hàng và back về home
          if (result == true && mounted) {
            await cartProvider.clearCart();
            if (mounted) {
              Navigator.of(context).popUntil((route) => route.isFirst);
              
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text('✅ Đặt hàng thành công!'),
                  backgroundColor: Colors.green,
                ),
              );
            }
          }
        }
      } else {
        throw Exception('Không thể mở ứng dụng MoMo');
      }

    } catch (e) {
      print('❌ Lỗi thanh toán: $e');
      
      // Parse error message
      String errorMessage = e.toString();
      if (errorMessage.startsWith('Exception: ')) {
        errorMessage = errorMessage.substring('Exception: '.length);
      }
      
      // Hiển thị dialog thay vì SnackBar
      if (mounted) {
        showDialog(
          context: context,
          builder: (context) => AlertDialog(
            title: Row(
              children: [
                Icon(Icons.error_outline, color: Colors.red, size: 28),
                SizedBox(width: 12),
                Text('Không thể đặt hàng', style: TextStyle(fontSize: 18)),
              ],
            ),
            content: Text(
              errorMessage,
              style: TextStyle(fontSize: 15, height: 1.5),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: Text('Đóng', style: TextStyle(fontSize: 16)),
              ),
            ],
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isProcessing = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = CartProvider.of(context);
    final subtotal = provider.totalPrice();
    final pointsDiscount = _pointsToUse.toDouble(); // 1 point = 1 VND
    final finalTotal = subtotal - _discountAmount - pointsDiscount;

    return Container(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.9, // Max 90% màn hình
      ),
      child: SingleChildScrollView(
        child: Container(
          width: double.infinity,
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.only(
              topRight: Radius.circular(30),
              topLeft: Radius.circular(30),
            ),
          ),
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
            // Product Summary Section
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.grey.shade50,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.grey.shade200),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(Icons.receipt_long, size: 18, color: kprimaryColor),
                      const SizedBox(width: 8),
                      const Text(
                        'Đơn hàng của bạn',
                        style: TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 16,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  ...provider.cart.asMap().entries.map((entry) {
                    final item = entry.value;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Row(
                        children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(color: Colors.grey.shade300),
                            ),
                            child: item.image != null
                                ? (item.image!.startsWith('http')
                                    ? ClipRRect(
                                        borderRadius: BorderRadius.circular(7),
                                        child: Image.network(
                                          item.image!,
                                          fit: BoxFit.cover,
                                          errorBuilder: (context, error, stackTrace) {
                                            return const Icon(Icons.fastfood, size: 20);
                                          },
                                        ),
                                      )
                                    : ClipRRect(
                                        borderRadius: BorderRadius.circular(7),
                                        child: Image.asset(item.image!, fit: BoxFit.cover),
                                      ))
                                : const Icon(Icons.fastfood, size: 20),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  item.title,
                                  style: const TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w500,
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  'x${item.quantity}',
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Colors.grey.shade600,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Text(
                            '${(item.price * item.quantity).toStringAsFixed(0)}đ',
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.bold,
                              color: Colors.red,
                            ),
                          ),
                        ],
                      ),
                    );
                  }).toList(),
                  const Divider(height: 20),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Tổng cộng (${provider.cart.length} món)',
                        style: TextStyle(
                          fontSize: 14,
                          color: Colors.grey.shade700,
                        ),
                      ),
                      Text(
                        '${subtotal.toStringAsFixed(0)}đ',
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: Colors.red,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),
            
            // Chọn ngày nhận đồ ăn
            Row(
              children: [
                Icon(Icons.calendar_today, size: 18, color: kprimaryColor),
                SizedBox(width: 8),
                Text(
                  'Chọn ngày nhận đồ ăn:',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 15,
                  ),
                ),
              ],
            ),
            SizedBox(height: 8),
            Row(
              children: [
                ElevatedButton.icon(
                  onPressed: _pickDate,
                  icon: Icon(Icons.event, size: 18),
                  label: Text(_selectedDate == null
                      ? 'Chọn ngày'
                      : '${_selectedDate!.day}/${_selectedDate!.month}/${_selectedDate!.year}'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: _selectedDate != null ? Colors.green.shade50 : null,
                    foregroundColor: _selectedDate != null ? Colors.green.shade900 : null,
                  ),
                ),
                if (_selectedDate != null) ...[
                  SizedBox(width: 8),
                  Icon(Icons.check_circle, color: Colors.green),
                ],
              ],
            ),
            
            // Chọn bữa ăn (sau khi đã chọn ngày)
            if (_selectedDate != null) ...[
              const SizedBox(height: 16),
              const Text(
                'Chọn bữa ăn:',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 16,
                ),
              ),
              const SizedBox(height: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(
                  border: Border.all(color: Colors.grey.shade300),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    isExpanded: true,
                    value: _selectedMealType,
                    hint: const Text('-- Chọn bữa ăn --'),
                    items: const [
                      DropdownMenuItem(
                        value: 'breakfast',
                        child: Row(
                          children: [
                            Icon(Icons.wb_sunny, color: Colors.orange, size: 20),
                            SizedBox(width: 8),
                            Text('Bữa sáng'),
                          ],
                        ),
                      ),
                      DropdownMenuItem(
                        value: 'lunch',
                        child: Row(
                          children: [
                            Icon(Icons.lunch_dining, color: Colors.green, size: 20),
                            SizedBox(width: 8),
                            Text('Bữa trưa'),
                          ],
                        ),
                      ),
                    ],
                    onChanged: (value) {
                      setState(() {
                        _selectedMealType = value;
                        _selectedSlot = null; // Reset slot khi đổi meal type
                        _availableSlots = []; // Reset slots khi đổi meal type
                      });
                      if (value != null) {
                        _validateMenuAndCart();
                        // Fetch lại slots theo mealType mới nếu đã chọn ngày
                        if (_selectedDate != null) {
                          setState(() => _isLoadingSlots = true);
                          _fetchSlotsForDate(_selectedDate!);
                        }
                      }
                    },
                  ),
                ),
              ),
              
              // Hiển thị kết quả validation menu
              if (_isCheckingMenu) ...[
                const SizedBox(height: 8),
                Row(
                  children: [
                    const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    ),
                    const SizedBox(width: 8),
                    const Text('Đang kiểm tra menu...', style: TextStyle(fontSize: 13)),
                  ],
                ),
              ] else if (_selectedMealType != null && _menuValidationMessage != null) ...[
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: _hasMenuForSelectedMeal ? Colors.green.shade50 : Colors.red.shade50,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: _hasMenuForSelectedMeal ? Colors.green.shade200 : Colors.red.shade200,
                    ),
                  ),
                  child: Row(
                    children: [
                      Icon(
                        _hasMenuForSelectedMeal ? Icons.check_circle : Icons.error,
                        color: _hasMenuForSelectedMeal ? Colors.green.shade700 : Colors.red.shade700,
                        size: 20,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          _menuValidationMessage!,
                          style: TextStyle(
                            color: _hasMenuForSelectedMeal ? Colors.green.shade900 : Colors.red.shade900,
                            fontSize: 13,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ],
            const SizedBox(height: 10),
            
            // Loading state
            if (_isLoadingSlots)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 16.0),
                child: Row(
                  children: [
                    const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    ),
                    const SizedBox(width: 12),
                    const Text('Đang kiểm tra lịch làm việc...'),
                  ],
                ),
              ),
            
            // Error state
            if (_slotError != null)
              Container(
                padding: const EdgeInsets.all(12),
                margin: const EdgeInsets.only(top: 8),
                decoration: BoxDecoration(
                  color: Colors.red.shade50,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: Colors.red.shade200),
                ),
                child: Row(
                  children: [
                    Icon(Icons.error_outline, color: Colors.red.shade700, size: 20),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _slotError!,
                        style: TextStyle(color: Colors.red.shade700, fontSize: 13),
                      ),
                    ),
                  ],
                ),
              ),
            
            // Empty state - có chọn ngày nhưng không có ca
            if (_selectedDate != null && !_isLoadingSlots && _slotError == null && _availableSlots.isEmpty)
              Container(
                padding: const EdgeInsets.all(16),
                margin: const EdgeInsets.only(top: 8),
                decoration: BoxDecoration(
                  color: Colors.orange.shade50,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: Colors.orange.shade200),
                ),
                child: Row(
                  children: [
                    Icon(Icons.info_outline, color: Colors.orange.shade700, size: 24),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'Căn tin không làm việc trong ngày này hoặc chưa có ca khả dụng',
                        style: TextStyle(
                          color: Colors.orange.shade800,
                          fontSize: 14,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            
            // Success state - có ca để chọn (chỉ hiển thị khi đã chọn meal type và có menu)
            if (_selectedDate != null && 
                _selectedMealType != null && 
                _hasMenuForSelectedMeal &&
                !_isLoadingSlots && 
                _availableSlots.isNotEmpty)
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    decoration: BoxDecoration(
                      color: Colors.green.shade50,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.access_time, color: Colors.green.shade700, size: 18),
                        const SizedBox(width: 8),
                        Text(
                          'Chọn ca nhận đồ ăn:',
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            color: Colors.green.shade900,
                            fontSize: 15,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 8),
                  ..._availableSlots.map((slot) => Container(
                    margin: const EdgeInsets.only(bottom: 4),
                    decoration: BoxDecoration(
                      color: _selectedSlot == slot ? Colors.green.shade50 : Colors.grey.shade50,
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(
                        color: _selectedSlot == slot ? Colors.green : Colors.grey.shade300,
                        width: _selectedSlot == slot ? 2 : 1,
                      ),
                    ),
                    child: ListTile(
                      dense: true,
                      title: Row(
                        children: [
                          Text(
                            slot.mealTypeIcon,
                            style: const TextStyle(fontSize: 16),
                          ),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              '${slot.name} (${slot.startTime} - ${slot.endTime})',
                              style: TextStyle(
                                fontWeight: _selectedSlot == slot ? FontWeight.bold : FontWeight.normal,
                                color: _selectedSlot == slot ? Colors.green.shade900 : Colors.black87,
                                fontSize: 15,
                              ),
                            ),
                          ),
                        ],
                      ),
                      subtitle: Text(
                        _getOrderWindowInfo(slot),
                        style: TextStyle(
                          fontSize: 12,
                          color: Colors.grey.shade600,
                        ),
                      ),
                      leading: Radio<TimeSlot>(
                        value: slot,
                        groupValue: _selectedSlot,
                        activeColor: Colors.green,
                        onChanged: (value) {
                          setState(() {
                            _selectedSlot = value;
                          });
                        },
                      ),
                    ),
                  )),
                ],
              ),
            const SizedBox(height: 10),
            TextField(
            controller: _couponController,
            enabled: !_isCouponApplied,
            textCapitalization: TextCapitalization.characters,
            decoration: InputDecoration(
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(30),
                borderSide: BorderSide(
                  color: _isCouponApplied ? Colors.green : Colors.grey.shade300,
                  width: _isCouponApplied ? 2 : 1,
                ),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(30),
                borderSide: BorderSide(
                  color: _isCouponApplied ? Colors.green : Colors.grey.shade300,
                  width: _isCouponApplied ? 2 : 1,
                ),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(30),
                borderSide: const BorderSide(
                  color: kprimaryColor,
                  width: 2,
                ),
              ),
              contentPadding: const EdgeInsets.symmetric(
                vertical: 5,
                horizontal: 15,
              ),
              filled: true,
              fillColor: _isCouponApplied ? Colors.green.shade50 : kcontentColor,
              hintText: _isCouponApplied ? _appliedCouponCode : "Nhập mã giảm giá",
              hintStyle: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                color: _isCouponApplied ? Colors.green.shade700 : Colors.grey,
              ),
              prefixIcon: _isCouponApplied
                  ? const Icon(Icons.check_circle, color: Colors.green)
                  : const Icon(Icons.local_offer, color: Colors.grey),
              suffixIcon: _isCouponApplied
                  ? IconButton(
                      icon: const Icon(Icons.close, color: Colors.red),
                      onPressed: _removeCoupon,
                    )
                  : TextButton(
                      onPressed: _isValidatingCoupon ? null : _applyCoupon,
                      child: _isValidatingCoupon
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: kprimaryColor,
                              ),
                            )
                          : const Text(
                              "Áp dụng",
                              style: TextStyle(
                                color: kprimaryColor,
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                    ),
            ),
          ),
          
            // Coupon message
            if (_couponMessage != null) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(
                  _isCouponApplied ? Icons.check_circle : Icons.info,
                  size: 16,
                  color: _isCouponApplied ? Colors.green : Colors.red,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    _couponMessage!,
                    style: TextStyle(
                      fontSize: 12,
                      color: _isCouponApplied ? Colors.green.shade700 : Colors.red,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
              ],
            ),
          ],
          
            const SizedBox(height: 20),

            // Loyalty Points Section
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.blue.shade50,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.blue.shade200),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          Icon(Icons.stars, color: Colors.amber.shade700, size: 20),
                          const SizedBox(width: 8),
                          const Text(
                            'Điểm tích lũy',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                      if (_isLoadingPoints)
                        const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      else
                        Text(
                          '$_availablePoints điểm',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: Colors.blue.shade900,
                          ),
                        ),
                    ],
                  ),
                  if (_availablePoints > 0) ...[
                    const SizedBox(height: 12),
                    Text(
                      'Dùng điểm: $_pointsToUse điểm = ${_pointsToUse.toStringAsFixed(0)}đ',
                      style: TextStyle(
                        fontSize: 14,
                        color: Colors.grey.shade700,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    Slider(
                      value: _pointsToUse.toDouble(),
                      min: 0,
                      max: _availablePoints.toDouble(),
                      divisions: _availablePoints > 0 ? _availablePoints : 1,
                      activeColor: Colors.blue,
                      label: '$_pointsToUse điểm',
                      onChanged: (value) {
                        setState(() {
                          _pointsToUse = value.toInt();
                        });
                      },
                    ),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '0 điểm',
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey.shade600,
                          ),
                        ),
                        Text(
                          '$_availablePoints điểm',
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey.shade600,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: Colors.amber.shade50,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.info_outline, size: 16, color: Colors.amber.shade800),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              '1 điểm = 1đ giảm giá',
                              style: TextStyle(
                                fontSize: 12,
                                color: Colors.amber.shade900,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ] else
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(
                        'Bạn chưa có điểm tích lũy',
                        style: TextStyle(
                          fontSize: 13,
                          color: Colors.grey.shade600,
                        ),
                      ),
                    ),
                ],
              ),
            ),
          
            const SizedBox(height: 20),
          
            // Subtotal
            Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                "Tạm tính",
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey,
                ),
              ),
              Text(
                "${subtotal.toStringAsFixed(0)}đ",
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
          
            // Discount row (only show if coupon applied)
            if (_isCouponApplied && _discountAmount > 0) ...[
            const SizedBox(height: 10),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    const Icon(Icons.local_offer, size: 16, color: Colors.green),
                    const SizedBox(width: 6),
                    Text(
                      "Giảm giá ($_appliedCouponCode)",
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: Colors.green,
                      ),
                    ),
                  ],
                ),
                Text(
                  "-${_discountAmount.toStringAsFixed(0)}đ",
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: Colors.green,
                  ),
                ),
              ],
            ),
          ],

            // Points discount row
            if (_pointsToUse > 0) ...[
            const SizedBox(height: 10),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(Icons.stars, size: 16, color: Colors.amber.shade700),
                    const SizedBox(width: 6),
                    Text(
                      "Dùng điểm ($_pointsToUse điểm)",
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: Colors.blue,
                      ),
                    ),
                  ],
                ),
                Text(
                  "-${pointsDiscount.toStringAsFixed(0)}đ",
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: Colors.blue,
                  ),
                ),
              ],
            ),
          ],
          
            const SizedBox(height: 10),
            const Divider(),
            const SizedBox(height: 10),
          
            // Final total
            Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                "Tổng tiền",
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                ),
              ),
              Text(
                "${finalTotal.toStringAsFixed(0)}đ",
                style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: Colors.red,
                ),
              ),
            ],
          ),
            const SizedBox(height: 20),
          
            // Payment button
            ElevatedButton(
            onPressed: (_isProcessing || _selectedDate == null || _selectedSlot == null) ? null : _handlePayment,
            style: ElevatedButton.styleFrom(
              backgroundColor: kprimaryColor,
              disabledBackgroundColor: Colors.grey.shade300,
              minimumSize: const Size(double.infinity, 55),
            ),
            child: _isProcessing
                ? const SizedBox(
                    height: 20,
                    width: 20,
                    child: CircularProgressIndicator(
                      color: Colors.white,
                      strokeWidth: 2,
                    ),
                  )
                : Text(
                    _selectedDate == null || _selectedSlot == null
                        ? "Vui lòng chọn ngày và ca nhận hàng"
                        : "Thanh toán",
                    style: TextStyle(
                      fontSize: 16,
                      color: (_selectedDate == null || _selectedSlot == null)
                          ? Colors.grey.shade600
                          : Colors.white,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
          ),
          ],
        ),
      ),
      ), // Closing Container for constraints
    );
  }
}
  
