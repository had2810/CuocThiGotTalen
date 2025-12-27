import 'package:flutter/material.dart';
import 'package:do_an_lap_trinh_mobile/constants.dart';
import 'package:do_an_lap_trinh_mobile/services/order_service.dart';
import 'package:do_an_lap_trinh_mobile/Provider/cart_provider.dart';
import 'package:provider/provider.dart';
import 'dart:async';

class PaymentWaitingScreen extends StatefulWidget {
  final String orderId;
  final String orderCode;
  final double totalAmount;

  const PaymentWaitingScreen({
    super.key,
    required this.orderId,
    required this.orderCode,
    required this.totalAmount,
  });

  @override
  State<PaymentWaitingScreen> createState() => _PaymentWaitingScreenState();
}

class _PaymentWaitingScreenState extends State<PaymentWaitingScreen> {
  Timer? _timer;
  int _secondsWaiting = 0;
  bool _isChecking = true;
  String? _paymentStatus;

  @override
  void initState() {
    super.initState();
    _startChecking();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _startChecking() {
    // Check ngay lập tức
    _checkOrderStatus();
    
    // Kiểm tra trạng thái mỗi 3 giây
    _timer = Timer.periodic(const Duration(seconds: 3), (timer) async {
      setState(() {
        _secondsWaiting += 3;
      });

      // Timeout sau 3 phút (đủ cho user thanh toán)
      if (_secondsWaiting >= 180) {
        _timer?.cancel();
        _showTimeout();
        return;
      }

      // Kiểm tra trạng thái đơn hàng
      await _checkOrderStatus();
    });
  }

  Future<void> _checkOrderStatus() async {
    try {
      final order = await OrderService.getOrderById(widget.orderId);
      
      print('🔍 [Payment] Checking order status: ${order?['paymentStatus']}');
      
      if (order != null) {
        final paymentStatus = order['paymentStatus'];

        setState(() {
          _paymentStatus = paymentStatus;
        });

        if (paymentStatus == 'Paid') {
          print('✅ [Payment] Payment confirmed as Paid!');
          // Thanh toán thành công
          _timer?.cancel();
          _showSuccess();
        } else if (paymentStatus == 'Failed') {
          // Thanh toán thất bại
          _timer?.cancel();
          _showFailure();
        } else {
          print('⏳ [Payment] Still pending...');
        }
        // Pending: tiếp tục poll
      }
    } catch (e) {
      print('Error checking order status: $e');
    }
  }

  void _showSuccess() {
    print('🎉 [Payment] _showSuccess called!');
    setState(() {
      _isChecking = false;
    });

    // Clear giỏ hàng khi thanh toán thành công
    Future.delayed(const Duration(milliseconds: 500), () async {
      if (mounted) {
        print('🛒 [Payment] Attempting to clear cart...');
        try {
          // Clear cart
          final cartProvider = Provider.of<CartProvider>(context, listen: false);
          await cartProvider.clearCart();
          print('✅ [Payment] Cart cleared successfully!');
        } catch (e) {
          print('❌ [Payment] Error clearing cart: $e');
        }
        
        // Pop về home và hiện thông báo
        if (mounted) {
          Navigator.of(context).popUntil((route) => route.isFirst);
          
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('✅ Đặt hàng thành công!'),
              backgroundColor: Colors.green,
              duration: Duration(seconds: 3),
            ),
          );
        }
      }
    });
  }

  void _showFailure() {
    setState(() {
      _isChecking = false;
    });

    // Hiển thị dialog lỗi rồi pop về checkout
    if (mounted) {
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (context) => AlertDialog(
          title: Row(
            children: [
              Icon(Icons.error_outline, color: Colors.red),
              SizedBox(width: 8),
              Text('Thanh toán thất bại'),
            ],
          ),
          content: Text('Giao dịch không thành công. Vui lòng thử lại.'),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(context).pop(); // Close dialog
                Navigator.of(context).pop(false); // Pop waiting screen với result = false
              },
              child: Text('Đóng'),
            ),
          ],
        ),
      );
    }
  }

  void _showTimeout() {
    if (mounted) {
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (context) => AlertDialog(
          title: Row(
            children: [
              Icon(Icons.access_time, color: Colors.orange),
              SizedBox(width: 8),
              Text('Chưa nhận được kết quả'),
            ],
          ),
          content: Text(
            'Chúng tôi chưa nhận được xác nhận từ MoMo.\n\n'
            'Đơn hàng ${widget.orderCode} đã được tạo.\n'
            'Vui lòng kiểm tra email hoặc danh sách đơn hàng để xác nhận.',
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(context).pop(); // Close dialog
                Navigator.of(context).pop(null); // Pop waiting screen
              },
              child: Text('Đóng'),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.of(context).pop(); // Close dialog
                // Reset timer và tiếp tục check
                setState(() {
                  _secondsWaiting = 0;
                });
                _checkOrderStatus();
              },
              child: Text('Tiếp tục chờ'),
            ),
          ],
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      child: Scaffold(
        backgroundColor: Colors.white,
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                // Animation
                if (_isChecking) ...[
                  const SizedBox(
                    width: 120,
                    height: 120,
                    child: CircularProgressIndicator(
                      color: kprimaryColor,
                      strokeWidth: 6,
                    ),
                  ),
                  const SizedBox(height: 40),
                  const Text(
                    'Đang xử lý thanh toán...',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Vui lòng hoàn tất thanh toán trên MoMo\nvà quay lại ứng dụng',
                    style: TextStyle(
                      fontSize: 16,
                      color: Colors.grey[600],
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 32),
                  Text(
                    'Đã chờ: ${_secondsWaiting}s',
                    style: TextStyle(
                      fontSize: 14,
                      color: Colors.grey[400],
                    ),
                  ),
                ] else ...[
                  Icon(
                    _paymentStatus == 'Paid' 
                        ? Icons.check_circle 
                        : Icons.error,
                    color: _paymentStatus == 'Paid' 
                        ? Colors.green 
                        : Colors.red,
                    size: 100,
                  ),
                  const SizedBox(height: 24),
                  Text(
                    _paymentStatus == 'Paid' 
                        ? 'Thanh toán thành công!' 
                        : 'Thanh toán thất bại',
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
                
                const SizedBox(height: 40),
                
                // Cancel button - cho phép user thoát và check sau
                if (_isChecking) ...[
                  Text(
                    'Mã đơn hàng: ${widget.orderCode}',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: Colors.grey[700],
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Tổng tiền: ${widget.totalAmount.toStringAsFixed(0)}₫',
                    style: TextStyle(
                      fontSize: 14,
                      color: Colors.grey[600],
                    ),
                  ),
                  const SizedBox(height: 24),
                  
                  // Button "Tôi đã thanh toán"
                  ElevatedButton.icon(
                    onPressed: () async {
                      // Force check lại ngay lập tức
                      await _checkOrderStatus();
                      if (_paymentStatus != 'Paid' && mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text('Chưa nhận được xác nhận thanh toán. Vui lòng đợi thêm...'),
                            backgroundColor: Colors.orange,
                          ),
                        );
                      }
                    },
                    icon: Icon(Icons.refresh),
                    label: Text('Tôi đã thanh toán'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: kprimaryColor,
                      padding: EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                    ),
                  ),
                  const SizedBox(height: 12),
                  
                  OutlinedButton.icon(
                    onPressed: () {
                      showDialog(
                        context: context,
                        builder: (context) => AlertDialog(
                          title: Text('Hủy kiểm tra?'),
                          content: Text(
                            'Đơn hàng ${widget.orderCode} đã được tạo.\n\n'
                            'Bạn có thể kiểm tra trạng thái thanh toán trong danh sách đơn hàng.',
                          ),
                          actions: [
                            TextButton(
                              onPressed: () => Navigator.pop(context),
                              child: Text('Tiếp tục chờ'),
                            ),
                            ElevatedButton(
                              onPressed: () {
                                Navigator.pop(context); // Close dialog
                                Navigator.of(context).pop(null); // Pop waiting screen
                              },
                              style: ElevatedButton.styleFrom(
                                backgroundColor: Colors.grey,
                              ),
                              child: Text('Kiểm tra sau'),
                            ),
                          ],
                        ),
                      );
                    },
                    icon: Icon(Icons.close),
                    label: Text('Kiểm tra sau'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Colors.grey,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
