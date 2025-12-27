import 'package:do_an_lap_trinh_mobile/Provider/user_provider.dart';
import 'package:do_an_lap_trinh_mobile/Provider/favorite_provider.dart';
import 'package:do_an_lap_trinh_mobile/Provider/notification_provider.dart';
import 'package:do_an_lap_trinh_mobile/screens/Home/Widget/app_widget.dart';
import 'package:do_an_lap_trinh_mobile/screens/login/forgot_password.dart';
import 'package:do_an_lap_trinh_mobile/screens/login/sign_up_screen.dart';
import 'package:do_an_lap_trinh_mobile/screens/login/otp_verification_screen.dart';
import 'package:do_an_lap_trinh_mobile/screens/nav_bar_screen.dart';
import 'package:do_an_lap_trinh_mobile/screens/broadcast_dialog.dart';
import 'package:do_an_lap_trinh_mobile/services/auth_service.dart';
import 'package:do_an_lap_trinh_mobile/services/socket_service.dart';
import 'package:do_an_lap_trinh_mobile/services/notification_service.dart';
import 'package:do_an_lap_trinh_mobile/models/user.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'dart:convert';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final AuthService _authService = AuthService();

  TextEditingController userEmailController = TextEditingController();
  TextEditingController userPasswordController = TextEditingController();
  
  bool _isLoading = false;
  bool _rememberMe = false;
  Map<String, String> _savedAccounts = {}; // email -> password
  List<String> _emailSuggestions = [];
  
  @override
  void initState() {
    super.initState();
    _loadSavedAccounts();
  }
  
  Future<void> _loadSavedAccounts() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final accountsJson = prefs.getString('saved_accounts');
      
      if (accountsJson != null) {
        final decoded = json.decode(accountsJson) as Map<String, dynamic>;
        setState(() {
          _savedAccounts = decoded.map((key, value) => MapEntry(key, value.toString()));
          _emailSuggestions = _savedAccounts.keys.toList();
        });
        print('✅ Loaded ${_savedAccounts.length} saved accounts');
      }
    } catch (e) {
      print('❌ Error loading saved accounts: $e');
    }
  }

  Future<void> _handleLogin() async {
    if (_formKey.currentState!.validate()) {
      setState(() {
        _isLoading = true;
      });

      try {
        final result = await _authService.login(
          email: userEmailController.text.trim(),
          password: userPasswordController.text,
        );

        if (result['success']) {
          // Login thành công - lưu user và token
          if (!mounted) return;
          
          print('🔐 Login result keys: ${result.keys}');
          
          final userProvider = Provider.of<UserProvider>(context, listen: false);
          final favoriteProvider = Provider.of<FavoriteProvider>(context, listen: false);
          final notificationProvider = Provider.of<NotificationProvider>(context, listen: false);
          
          final userData = result['user'];
          
          print('👤 User data: $userData');
          
          if (userData != null) {
            final user = User.fromJson(userData);
            print('💾 Saving user...');
            print('   User ID: ${user.id}');
            print('   Email: ${user.email}');
            
            await userProvider.setUser(user, user.id);
            
            // Lưu hoặc xóa credentials tùy theo Remember Me
            final prefs = await SharedPreferences.getInstance();
            if (_rememberMe) {
              print('💾 Saving credentials for remember me');
              // Lấy danh sách tài khoản hiện tại
              final accountsJson = prefs.getString('saved_accounts');
              Map<String, String> accounts = {};
              if (accountsJson != null) {
                final decoded = json.decode(accountsJson) as Map<String, dynamic>;
                accounts = decoded.map((key, value) => MapEntry(key, value.toString()));
              }
              // Thêm/cập nhật tài khoản này
              accounts[userEmailController.text.trim()] = userPasswordController.text;
              // Lưu lại
              await prefs.setString('saved_accounts', json.encode(accounts));
            } else {
              // Xóa tài khoản này khỏi danh sách nếu không chọn remember me
              final accountsJson = prefs.getString('saved_accounts');
              if (accountsJson != null) {
                final decoded = json.decode(accountsJson) as Map<String, dynamic>;
                Map<String, String> accounts = decoded.map((key, value) => MapEntry(key, value.toString()));
                accounts.remove(userEmailController.text.trim());
                if (accounts.isEmpty) {
                  await prefs.remove('saved_accounts');
                } else {
                  await prefs.setString('saved_accounts', json.encode(accounts));
                }
              }
            }
            
            // Set userId cho FavoriteProvider
            print('❤️ Setting userId for FavoriteProvider: ${user.id}');
            favoriteProvider.setUserId(user.id);
            
            // Khởi tạo Socket.IO connection cho real-time updates
            print('🔌 Initializing socket for real-time updates...');
            await SocketService.initSocket();
            
            // Load notifications
            print('📬 Loading notifications...');
            await notificationProvider.loadNotifications(user.id);
            
            print('✅ Login complete');
            
            // Hiển thị SnackBar
            if (mounted) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(result['message'] ?? 'Đăng nhập thành công'),
                  backgroundColor: Colors.green,
                  duration: const Duration(seconds: 1),
                ),
              );
            }
            
            // Navigate to home
            await Future.delayed(const Duration(milliseconds: 300));
            if (!mounted) return;
            
            print('🏠 Navigating to home...');
            Navigator.pushReplacement(
              context,
              MaterialPageRoute(builder: (context) => const BottomNavBar()),
            );
            
            return; // Return to prevent further execution
            
          } else {
            print('❌ Missing user data!');
          }
        } else {
          // Kiểm tra nếu cần OTP verification
          print('🔍 Login failed. Checking requireOTP...');
          print('   requireOTP value: ${result['requireOTP']}');
          print('   requireOTP type: ${result['requireOTP'].runtimeType}');
          print('   Full result: $result');
          
          if (result['requireOTP'] == true) {
            // Tài khoản chưa active - hiện dialog xác thực
            if (!mounted) return;
            
            print('✅ Showing OTP dialog...');
            
            showDialog(
              context: context,
              barrierDismissible: false,
              builder: (BuildContext context) {
                return AlertDialog(
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                  title: Row(
                    children: [
                      Icon(Icons.warning_amber_rounded, color: Colors.orange[700], size: 28),
                      const SizedBox(width: 12),
                      const Expanded(
                        child: Text(
                          'Tài khoản chưa kích hoạt',
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                  content: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        result['message'] ?? 'Tài khoản chưa được kích hoạt. Vui lòng xác thực mã OTP.',
                        style: const TextStyle(fontSize: 15),
                      ),
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.orange[50],
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: Colors.orange.shade200),
                        ),
                        child: Row(
                          children: [
                            Icon(Icons.email_outlined, color: Colors.orange[700], size: 20),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                userEmailController.text.trim(),
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600,
                                  color: Colors.orange[900],
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  actions: [
                    TextButton(
                      onPressed: () {
                        Navigator.of(context).pop();
                      },
                      child: const Text(
                        'Hủy',
                        style: TextStyle(color: Colors.grey),
                      ),
                    ),
                    ElevatedButton.icon(
                      onPressed: () async {
                        final navigator = Navigator.of(context);
                        final messenger = ScaffoldMessenger.of(context);
                        
                        navigator.pop(); // Đóng dialog OTP warning
                        
                        // Hiện loading
                        showDialog(
                          context: context,
                          barrierDismissible: false,
                          builder: (context) => const Center(
                            child: CircularProgressIndicator(color: Colors.orange),
                          ),
                        );
                        
                        // GỬI LẠI OTP MỚI
                        final resendResult = await _authService.resendOTP(
                          email: userEmailController.text.trim(),
                        );
                        
                        if (!mounted) return;
                        navigator.pop(); // Đóng loading
                        
                        if (resendResult['success']) {
                          if (!mounted) return;
                          
                          // Navigate sang OTP screen
                          await navigator.pushReplacement(
                            MaterialPageRoute(
                              builder: (context) => OTPVerificationScreen(
                                email: userEmailController.text.trim(),
                                fullName: result['user']?['fullName'] ?? '',
                              ),
                            ),
                          );
                        } else {
                          // Gửi thất bại
                          messenger.showSnackBar(
                            SnackBar(
                              content: Text(resendResult['message'] ?? 'Gửi OTP thất bại'),
                              backgroundColor: Colors.red,
                            ),
                          );
                        }
                      },
                      icon: const Icon(Icons.verified_user, size: 18),
                      label: const Text('Xác thực ngay'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.orange,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                    ),
                  ],
                );
              },
            );
          } else {
            // Login thất bại - lỗi khác
            if (!mounted) return;
            
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text(result['message'] ?? 'Đăng nhập thất bại'),
                backgroundColor: Colors.red,
              ),
            );
          }
        }
      } catch (e) {
        if (!mounted) return;
        
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Lỗi: $e'),
            backgroundColor: Colors.red,
          ),
        );
      } finally {
        if (mounted) {
          setState(() {
            _isLoading = false;
          });
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Stack(
        children: [
          /// Background Gradient
          Container(
            width: MediaQuery.of(context).size.width,
            height: MediaQuery.of(context).size.width / 1.2,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xFFff5c30), Color(0xFFe74b1a)],
              ),
            ),
          ),

          /// White Box
          Container(
            margin: EdgeInsets.only(
              top: MediaQuery.of(context).size.height / 3,
            ),
            height: MediaQuery.of(context).size.height / 2,
            width: MediaQuery.of(context).size.width,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.only(
                topLeft: Radius.circular(40),
                topRight: Radius.circular(40),
              ),
            ),
          ),

          /// Logo + Form
          Container(
            margin: EdgeInsets.only(top: 60.0, left: 20, right: 20),
            child: SingleChildScrollView(
              child: Column(
                children: [
                  /// Logo
                  Center(
                    child: Image.asset(
                      "images/Login_logo.png",
                      width: MediaQuery.of(context).size.width / 1.5,
                      fit: BoxFit.cover,
                    ),
                  ),

                  SizedBox(height: 50.0),

                  /// Form Box
                  Material(
                    elevation: 5.0,
                    borderRadius: BorderRadius.circular(20),
                    child: Container(
                      padding: EdgeInsets.symmetric(horizontal: 20.0),
                      width: MediaQuery.of(context).size.width,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Form(
                        key: _formKey,
                        child: Column(
                          children: [
                            SizedBox(height: 30.0),
                            Text(
                              "Đăng nhập",
                              style: AppWidget.LightextFeildStyle(),
                            ),
                            SizedBox(height: 30.0),

                            /// Email Input with Autocomplete
                            Autocomplete<String>(
                              optionsBuilder: (TextEditingValue textEditingValue) {
                                if (textEditingValue.text.isEmpty) {
                                  return _emailSuggestions;
                                }
                                return _emailSuggestions.where((String option) {
                                  return option.toLowerCase().contains(textEditingValue.text.toLowerCase());
                                });
                              },
                              onSelected: (String selection) {
                                userEmailController.text = selection;
                                // Tự động điền password tương ứng
                                if (_savedAccounts.containsKey(selection)) {
                                  setState(() {
                                    userPasswordController.text = _savedAccounts[selection]!;
                                    _rememberMe = true;
                                  });
                                  print('✅ Auto-filled password for: $selection');
                                }
                              },
                              fieldViewBuilder: (context, controller, focusNode, onEditingComplete) {
                                // Sync với userEmailController
                                controller.text = userEmailController.text;
                                controller.addListener(() {
                                  userEmailController.text = controller.text;
                                });
                                
                                return TextFormField(
                                  controller: controller,
                                  focusNode: focusNode,
                                  keyboardType: TextInputType.emailAddress,
                                  textCapitalization: TextCapitalization.none,
                                  validator: (value) {
                                    if (value == null || value.isEmpty) {
                                      return 'Vui lòng nhập email';
                                    }
                                    if (!value.contains('@')) {
                                      return 'Email không hợp lệ';
                                    }
                                    return null;
                                  },
                                  decoration: InputDecoration(
                                    hintText: 'Email',
                                    hintStyle: AppWidget.semiBoldTextFeildStyle(),
                                    prefixIcon: Icon(Icons.email_outlined),
                                  ),
                                  onEditingComplete: onEditingComplete,
                                );
                              },
                            ),

                            SizedBox(height: 30.0),

                            /// Password Input
                            TextFormField(
                              controller: userPasswordController,
                              obscureText: true,
                              textCapitalization: TextCapitalization.none,
                              validator: (value) {
                                if (value == null || value.isEmpty) {
                                  return 'Vui lòng nhập mật khẩu';
                                }
                                if (value.length < 8) {
                                  return 'Mật khẩu phải có ít nhất 8 ký tự';
                                }
                                return null;
                              },
                              decoration: InputDecoration(
                                hintText: 'Password',
                                hintStyle: AppWidget.semiBoldTextFeildStyle(),
                                prefixIcon: Icon(Icons.password_outlined),
                              ),
                            ),

                            SizedBox(height: 20.0),

                            /// Remember Me Checkbox
                            Row(
                              children: [
                                Checkbox(
                                  value: _rememberMe,
                                  onChanged: (value) {
                                    setState(() {
                                      _rememberMe = value ?? false;
                                    });
                                  },
                                  activeColor: Color(0Xffff5722),
                                ),
                                Text(
                                  "Ghi nhớ đăng nhập",
                                  style: TextStyle(
                                    fontSize: 14.0,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                                Spacer(),
                                /// Forgot Password
                                GestureDetector(
                                  onTap: () {
                                    Navigator.push(
                                      context,
                                      MaterialPageRoute(
                                        builder: (context) => const ForgotPassword(),
                                      ),
                                    );
                                  },
                                  child: Text(
                                    "Quên mật khẩu?",
                                    style: AppWidget.semiBoldTextFeildStyle(),
                                  ),
                                ),
                              ],
                            ),

                            SizedBox(height: 50.0),

                            /// Login Button
                            GestureDetector(
                              onTap: _isLoading ? null : _handleLogin,
                              child: Material(
                                elevation: 5.0,
                                borderRadius: BorderRadius.circular(20),
                                child: Container(
                                  padding: EdgeInsets.symmetric(vertical: 8.0),
                                  width: 200,
                                  decoration: BoxDecoration(
                                    color: _isLoading ? Colors.grey : Color(0Xffff5722),
                                    borderRadius: BorderRadius.circular(20),
                                  ),
                                  child: Center(
                                    child: _isLoading
                                        ? SizedBox(
                                            height: 20,
                                            width: 20,
                                            child: CircularProgressIndicator(
                                              color: Colors.white,
                                              strokeWidth: 2,
                                            ),
                                          )
                                        : Text(
                                            "Đăng nhập",
                                            style: TextStyle(
                                              color: Colors.white,
                                              fontSize: 18.0,
                                              fontFamily: 'Poppins1',
                                              fontWeight: FontWeight.bold,
                                            ),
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

                  SizedBox(height: 20.0),

                  /// Register Button
                  GestureDetector(
                              onTap: () {
                                Navigator.push(
                                  context,
                                  MaterialPageRoute(builder: (context) => SignUpScreen()),
                                );
                              },
                              child: Material(
                                elevation: 3.0,
                                borderRadius: BorderRadius.circular(20),
                                child: Container(
                                  padding: EdgeInsets.symmetric(vertical: 8.0),
                                  width: 200,
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    border: Border.all(color: Color(0Xffff5722), width: 2),
                                    borderRadius: BorderRadius.circular(20),
                                  ),
                                  child: Center(
                                    child: Text(
                                      "Đăng ký",
                                      style: TextStyle(
                                        color: Color(0Xffff5722),
                                        fontSize: 18.0,
                                        fontFamily: 'Poppins1',
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
