import 'package:do_an_lap_trinh_mobile/screens/Cart/cart_screen.dart';
import 'package:do_an_lap_trinh_mobile/screens/favorite/favorite_screen.dart';
import 'package:do_an_lap_trinh_mobile/screens/Home/home_screen.dart';
import 'package:do_an_lap_trinh_mobile/screens/profile/profile_screen.dart';
import 'package:do_an_lap_trinh_mobile/screens/chat/chat_screen.dart';
import 'package:do_an_lap_trinh_mobile/Provider/chat_provider.dart';
import 'package:do_an_lap_trinh_mobile/Provider/user_provider.dart';
import 'package:do_an_lap_trinh_mobile/services/notification_service.dart';
import 'package:do_an_lap_trinh_mobile/screens/broadcast_dialog.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../constants.dart';

class BottomNavBar extends StatefulWidget {
  const BottomNavBar({super.key});

  @override
  State<BottomNavBar> createState() => _BottomNavBarState();
}

class _BottomNavBarState extends State<BottomNavBar> {
  int currentIndex = 0;
  final homeScreenKey = GlobalKey<HomeScreenState>();
  bool _hasCheckedBroadcasts = false;
  
  late List screens;

  @override
  void initState() {
    super.initState();
    
    screens = [
      HomeScreen(key: homeScreenKey),
      Favorite(onNavigateToCart: () {
        setState(() {
          currentIndex = 2;
        });
      }),
      const CartScreen(),
      const ChatScreen(),
      const Profile(),
    ];
    
    // Check broadcast sau khi widget mounted
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _checkForBroadcasts();
    });
  }
  
  Future<void> _checkForBroadcasts() async {
    if (_hasCheckedBroadcasts) return;
    _hasCheckedBroadcasts = true;
    
    await Future.delayed(const Duration(milliseconds: 500));
    if (!mounted) {
      print('❌ Widget not mounted, cannot check broadcasts');
      return;
    }
    
    final userProvider = Provider.of<UserProvider>(context, listen: false);
    final user = userProvider.currentUser;
    
    if (user == null) {
      print('❌ No user found');
      return;
    }
    
    print('📢 Checking for unseen broadcasts...');
    print('📢 User ID: ${user.id}');
    
    try {
      final broadcasts = await NotificationService.getUnseenBroadcasts(user.id);
      print('📢 API call successful!');
      print('📢 Found ${broadcasts.length} unseen broadcasts');
      
      if (broadcasts.isNotEmpty) {
        print('📢 Broadcast details:');
        for (var b in broadcasts) {
          print('   - ${b.title}');
        }
      }
      
      // Hiển thị broadcast MỚI NHẤT
      if (broadcasts.isNotEmpty && mounted) {
        final latestBroadcast = broadcasts.first;
        print('🎬 Showing dialog for: ${latestBroadcast.title}');
        await BroadcastDialog.show(context, latestBroadcast, user.id);
        print('🎬 Dialog show complete');
      } else {
        print('📢 No broadcasts to show');
      }
    } catch (e, stackTrace) {
      print('❌ Error loading broadcasts: $e');
      print('❌ Stack trace: $stackTrace');
    }
  }
  
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      resizeToAvoidBottomInset: false,
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          if (currentIndex == 0) {
            // Nếu đang ở trang home, scroll lên đầu
            homeScreenKey.currentState?.scrollToTop();
          } else {
            // Nếu không, chuyển về trang home
            setState(() {
              currentIndex = 0;
            });
          }
        },
        shape: const CircleBorder(),
        backgroundColor: kprimaryColor,
        child: const Icon(Icons.home, color: Colors.white, size: 35),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerDocked,
      bottomNavigationBar: BottomAppBar(
        elevation: 1,
        height: 60,
        color: Colors.white,
        shape: const CircularNotchedRectangle(),
        notchMargin: 10,
        clipBehavior: Clip.antiAliasWithSaveLayer,
        child: Row(
          mainAxisSize: MainAxisSize.max,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            IconButton(
              onPressed: () {
                setState(() {
                  currentIndex = 1;
                });
              },
              icon: Icon(
                Icons.favorite_border,
                size: 30,
                color: currentIndex == 1 ? kprimaryColor : Colors.grey.shade400,
              ),
            ),
            IconButton(
              onPressed: () {
                setState(() {
                  currentIndex = 2;
                });
              },
              icon: Icon(
                Icons.shopping_cart_outlined,
                size: 30,
                color: currentIndex == 2 ? kprimaryColor : Colors.grey.shade400,
              ),
            ),
            const SizedBox(width: 15),
            // Chat icon with badge
            Stack(
              children: [
                IconButton(
                  onPressed: () {
                    setState(() {
                      currentIndex = 3;
                    });
                  },
                  icon: Icon(
                    Icons.chat_bubble_outline,
                    size: 30,
                    color: currentIndex == 3 ? kprimaryColor : Colors.grey.shade400,
                  ),
                ),
                // Badge cho unread messages
                Consumer<ChatProvider>(
                  builder: (context, chatProvider, child) {
                    final unreadCount = chatProvider.unreadCount;
                    if (unreadCount == 0) return const SizedBox.shrink();
                    
                    return Positioned(
                      right: 8,
                      top: 8,
                      child: Container(
                        padding: const EdgeInsets.all(4),
                        decoration: BoxDecoration(
                          color: Colors.red,
                          shape: BoxShape.circle,
                        ),
                        constraints: const BoxConstraints(
                          minWidth: 18,
                          minHeight: 18,
                        ),
                        child: Text(
                          unreadCount > 99 ? '99+' : unreadCount.toString(),
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                          ),
                          textAlign: TextAlign.center,
                        ),
                      ),
                    );
                  },
                ),
              ],
            ),
            IconButton(
              onPressed: () {
                setState(() {
                  currentIndex = 4;
                });
              },
              icon: Icon(
                Icons.person,
                size: 30,
                color: currentIndex == 4 ? kprimaryColor : Colors.grey.shade400,
              ),
            ),
          ],
        ),
      ),

      body: screens[currentIndex],
    );
  }
}
