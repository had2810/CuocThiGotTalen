import 'dart:async';
import 'package:do_an_lap_trinh_mobile/Provider/cart_provider.dart';
import 'package:do_an_lap_trinh_mobile/models/banner.dart' as app_banner;
import 'package:do_an_lap_trinh_mobile/models/category.dart';
import 'package:do_an_lap_trinh_mobile/models/product.dart';
import 'package:do_an_lap_trinh_mobile/models/menu.dart';
import 'package:do_an_lap_trinh_mobile/screens/Cart/cart_screen.dart';
import 'package:do_an_lap_trinh_mobile/screens/Home/Widget/product_cart.dart';
import 'package:do_an_lap_trinh_mobile/screens/Home/Widget/search_bar.dart';
import 'package:do_an_lap_trinh_mobile/screens/Home/Widget/home_shimmer_loading.dart';
import 'package:do_an_lap_trinh_mobile/services/services.dart';
import 'package:do_an_lap_trinh_mobile/services/menu_service.dart';
import 'package:do_an_lap_trinh_mobile/services/recently_viewed_service.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'Widget/home_app_bar.dart';
import 'Widget/image_slider.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => HomeScreenState();
}

class HomeScreenState extends State<HomeScreen> with WidgetsBindingObserver, RouteAware {
  int currentSlider = 0;
  int selectedIndex = 0;
  final ScrollController _scrollController = ScrollController();
  
  // Services
  final ProductService _productService = ProductService();
  final CategoryService _categoryService = CategoryService();
  
  // Data
  List<Product> products = [];
  List<Category> categories = [];
  List<Product> recentlyViewedProducts = [];
  List<Product> discountedProducts = [];
  List<app_banner.Banner> banners = [];
  
  // Menu data
  DailyMenu? todayBreakfastMenu;
  DailyMenu? todayLunchMenu;
  DailyMenu? tomorrowBreakfastMenu;
  DailyMenu? tomorrowLunchMenu;
  List<Product> breakfastProducts = [];
  List<Product> lunchProducts = [];
  List<Product> tomorrowBreakfastProducts = [];
  List<Product> tomorrowLunchProducts = [];
  
  bool isLoading = true;
  bool isLoadingMenus = true;
  String? errorMessage;
  String searchQuery = '';
  bool isSearching = false;
  Timer? _searchDebounce;
  
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    loadData();
    _loadMenus(); // Load menu hôm nay và ngày mai
  }
  
  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _searchDebounce?.cancel();
    _scrollController.dispose();
    super.dispose();
  }
  
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      // Reload recently viewed khi app quay lại foreground
      if (mounted) {
        _loadRecentlyViewed();
      }
    }
  }
  
  // Called when this route is popped and returned to
  void didPopNext() {
    print('🔙 Returned to HomeScreen');
    _loadRecentlyViewed();
  }

  void scrollToTop() {
    if (_scrollController.hasClients) {
      _scrollController.animateTo(
        0,
        duration: const Duration(milliseconds: 500),
        curve: Curves.easeOut,
      );
    }
  }
  
  Future<void> loadData() async {
    if (!mounted) return;
    
    setState(() {
      isLoading = true;
      errorMessage = null;
    });
    
    try {
      // Load categories, products, recently viewed và discounted products đồng thời
      final results = await Future.wait([
        _categoryService.getCategories(),
        _productService.getProducts(limit: 50),
        RecentlyViewedService.getRecentlyViewed(),
        _productService.getDiscountedProducts(limit: 10),
        BannerService().getBanners(), // Thêm lấy banner
      ]);
      
      if (!mounted) return;
      
      setState(() {
        categories = results[0] as List<Category>;
        products = results[1] as List<Product>;
        recentlyViewedProducts = results[2] as List<Product>;
        discountedProducts = results[3] as List<Product>;
        banners = results[4] as List<app_banner.Banner>;
        isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      
      setState(() {
        isLoading = false;
        errorMessage = 'Lỗi tải dữ liệu: $e';
      });
      print('Error loading data: $e');
    }
  }
  
  // Reload recently viewed products (lightweight, không reload toàn bộ)
  Future<void> _loadRecentlyViewed() async {
    print('🔄 Reloading recently viewed...');
    try {
      final recent = await RecentlyViewedService.getRecentlyViewed();
      print('✅ Recently viewed loaded: ${recent.length} items');
      
      // Fetch updated product data from API để có rating mới nhất
      if (recent.isNotEmpty) {
        final updatedProducts = <Product>[];
        for (var product in recent) {
          if (product.id != null) {
            try {
              final updated = await _productService.getProductById(product.id!);
              updatedProducts.add(updated);
            } catch (e) {
              // Nếu lỗi thì dùng data cũ
              updatedProducts.add(product);
            }
          }
        }
        
        if (!mounted) return;
        setState(() {
          recentlyViewedProducts = updatedProducts;
        });
        print('✅ Recently viewed updated with fresh data from API');
      } else {
        if (!mounted) return;
        setState(() {
          recentlyViewedProducts = recent;
        });
      }
      
      print('✅ UI updated with recently viewed');
    } catch (e) {
      print('Error loading recently viewed: $e');
    }
  }

  // Load menu hôm nay và ngày mai
  Future<void> _loadMenus() async {
    print('🍽️ Loading today and tomorrow menus...');
    
    setState(() {
      isLoadingMenus = true;
    });

    try {
      final now = DateTime.now();
      final today = DateTime(now.year, now.month, now.day);
      final tomorrow = today.add(const Duration(days: 1));
      
      // Load cả 2 ngày song song
      final results = await Future.wait([
        MenuService.getMenusForDate(today),
        MenuService.getMenusForDate(tomorrow),
      ]);
      
      final todayMenus = results[0];
      final tomorrowMenus = results[1];
      
      if (!mounted) return;
      
      setState(() {
        // Today menus
        todayBreakfastMenu = todayMenus['breakfast'];
        todayLunchMenu = todayMenus['lunch'];
        breakfastProducts = todayBreakfastMenu?.getProducts() ?? [];
        lunchProducts = todayLunchMenu?.getProducts() ?? [];
        
        // Tomorrow menus
        tomorrowBreakfastMenu = tomorrowMenus['breakfast'];
        tomorrowLunchMenu = tomorrowMenus['lunch'];
        tomorrowBreakfastProducts = tomorrowBreakfastMenu?.getProducts() ?? [];
        tomorrowLunchProducts = tomorrowLunchMenu?.getProducts() ?? [];
        
        isLoadingMenus = false;
      });
      
      print('✅ TODAY - Breakfast: ${breakfastProducts.length}, Lunch: ${lunchProducts.length}');
      print('✅ TOMORROW - Breakfast: ${tomorrowBreakfastProducts.length}, Lunch: ${tomorrowLunchProducts.length}');
    } catch (e) {
      print('❌ Error loading menus: $e');
      if (!mounted) return;
      setState(() {
        isLoadingMenus = false;
      });
    }
  }

  
  // Tìm kiếm sản phẩm
  Future<void> searchProducts(String query) async {
    final trimmedQuery = query.trim();
    
    if (trimmedQuery.isEmpty) {
      if (!mounted) return;
      setState(() {
        searchQuery = '';
        isSearching = false;
      });
      await loadData();
      return;
    }

    print('🔍 Search triggered with query: "$trimmedQuery"');
    
    if (!mounted) return;
    setState(() {
      isSearching = true;
      searchQuery = trimmedQuery;
    });

    try {
      final searchResults = await _productService.getProducts(
        limit: 50,
        search: trimmedQuery,
      );
      
      print('✅ Search results: ${searchResults.length} products found');
      
      if (!mounted) return;
      setState(() {
        products = searchResults;
        isSearching = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        isSearching = false;
        errorMessage = 'Lỗi tìm kiếm: $e';
      });
      print('❌ Error searching products: $e');
    }
  }

  // Lọc products theo category đã chọn và search query
  List<Product> get filteredProducts {
    List<Product> filtered = products;
    
    // Lọc theo category nếu có chọn
    if (selectedIndex > 0 && categories.isNotEmpty) {
      final selectedCategory = categories[selectedIndex - 1];
      filtered = filtered.where((product) {
        return product.category == selectedCategory.title || 
               product.category == selectedCategory.id;
      }).toList();
    }
    
    // Nếu đang tìm kiếm, products đã được lọc từ API
    // Nếu không, lọc local theo search query (nếu có)
    if (!isSearching && searchQuery.isNotEmpty) {
      filtered = filtered.where((product) {
        final title = product.title.toLowerCase();
        final description = product.description.toLowerCase();
        final query = searchQuery.toLowerCase();
        return title.contains(query) || description.contains(query);
      }).toList();
    }
    
    return filtered;
  }
  
  @override
  Widget build(BuildContext context) {
    final cartProvider = Provider.of<CartProvider>(context);
    final cartItemCount = cartProvider.totalItems;

    return Scaffold(
      backgroundColor: Colors.white,
      floatingActionButton: cartItemCount > 0
          ? SizedBox(
              width: 65,
              height: 65,
              child: FloatingActionButton(
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (context) => const CartScreen()),
                  );
                },
                backgroundColor: Colors.orange,
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    const Icon(Icons.shopping_cart, color: Colors.white, size: 32),
                    Positioned(
                      right: -15,
                      top: -15,
                      child: Container(
                        padding: const EdgeInsets.all(5),
                        decoration: BoxDecoration(
                          color: Colors.red,
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 2),
                        ),
                        constraints: const BoxConstraints(
                          minWidth: 22,
                          minHeight: 22,
                        ),
                        child: Center(
                          child: Text(
                            '$cartItemCount',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            )
          : null,
      body: isLoading
          ? const HomeShimmerLoading()
          : errorMessage != null
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.error_outline, size: 60, color: Colors.red),
                      SizedBox(height: 16),
                      Text(errorMessage!, textAlign: TextAlign.center),
                      SizedBox(height: 16),
                      ElevatedButton(
                        onPressed: loadData,
                        child: Text('Thử lại'),
                      ),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: loadData,
                  child: SingleChildScrollView(
                    controller: _scrollController,
                    physics: AlwaysScrollableScrollPhysics(),
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          SizedBox(height: 35),
                          //for custom appbar
                          CustomAppBar(),
                          SizedBox(height: 20),
                          //for search bar
                          MySearchBar(
                            onSearch: (query) {
                              // Tìm kiếm ngay khi nhấn nút search
                              print('🔍 onSearch callback called with: "$query"');
                              _searchDebounce?.cancel();
                              searchProducts(query);
                            },
                            onSearchChanged: (query) {
                              // Tìm kiếm real-time với debounce
                              _searchDebounce?.cancel();
                              
                              if (query.isEmpty) {
                                setState(() {
                                  searchQuery = '';
                                  isSearching = false;
                                });
                                loadData();
                              } else {
                                // Debounce: đợi 800ms sau khi người dùng ngừng gõ
                                _searchDebounce = Timer(Duration(milliseconds: 800), () {
                                  searchProducts(query);
                                });
                              }
                            },
                          ),
                          SizedBox(height: 20),
                          //for image slider
                          ImageSlider(
                            currentSlide: currentSlider,
                            onChange: (value) {
                              setState(() {
                                currentSlider = value;
                              });
                            },
                            banners: banners,
                          ),
                          SizedBox(height: 20),
                          //for category selection
                          if (categories.isNotEmpty)
                            SizedBox(
                              height: 130,
                              child: ListView.builder(
                                scrollDirection: Axis.horizontal,
                                physics: BouncingScrollPhysics(),
                                itemCount: categories.length + 1, // +1 cho "All"
                                padding: EdgeInsets.only(right: 20),
                                itemBuilder: (context, index) {
                                  // Item đầu tiên là "All"
                                  if (index == 0) {
                                    return GestureDetector(
                                      onTap: () {
                                        setState(() {
                                          selectedIndex = 0;
                                        });
                                      },
                                      child: Container(
                                        padding: EdgeInsets.all(5),
                                        margin: EdgeInsets.only(right: 10),
                                        decoration: BoxDecoration(
                                          borderRadius: BorderRadius.circular(15),
                                          color: selectedIndex == 0
                                              ? Colors.blue[200]
                                              : Colors.transparent,
                                        ),
                                        child: Column(
                                          children: [
                                            Container(
                                              height: 65,
                                              width: 65,
                                              decoration: BoxDecoration(
                                                shape: BoxShape.circle,
                                                color: Colors.grey[300],
                                              ),
                                              child: Icon(Icons.apps, size: 40),
                                            ),
                                            const SizedBox(height: 5),
                                            Text(
                                              "Tất cả",
                                              style: TextStyle(
                                                fontSize: 16,
                                                fontWeight: FontWeight.bold,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    );
                                  }
                                  
                                  final category = categories[index - 1];
                                  return GestureDetector(
                                    onTap: () {
                                      setState(() {
                                        selectedIndex = index;
                                      });
                                    },
                                    child: Container(
                                      padding: EdgeInsets.all(5),
                                      margin: EdgeInsets.only(right: 10),
                                      decoration: BoxDecoration(
                                        borderRadius: BorderRadius.circular(15),
                                        color: selectedIndex == index
                                            ? Colors.blue[200]
                                            : Colors.transparent,
                                      ),
                                      child: Column(
                                        children: [
                                          Container(
                                            height: 65,
                                            width: 65,
                                            decoration: BoxDecoration(
                                              shape: BoxShape.circle,
                                              color: Colors.grey[200],
                                            ),
                                            child: category.image != null && category.image!.isNotEmpty
                                                ? ClipOval(
                                                    child: Image.network(
                                                      category.image!,
                                                      fit: BoxFit.cover,
                                                      loadingBuilder: (context, child, loadingProgress) {
                                                        if (loadingProgress == null) return child;
                                                        return Center(
                                                          child: CircularProgressIndicator(
                                                            strokeWidth: 2,
                                                            value: loadingProgress.expectedTotalBytes != null
                                                                ? loadingProgress.cumulativeBytesLoaded /
                                                                    loadingProgress.expectedTotalBytes!
                                                                : null,
                                                          ),
                                                        );
                                                      },
                                                      errorBuilder: (context, error, stackTrace) {
                                                        print('Error loading category image: $error');
                                                        return Icon(Icons.fastfood, size: 40, color: Colors.orange);
                                                      },
                                                    ),
                                                  )
                                                : Icon(Icons.fastfood, size: 40, color: Colors.orange),
                                          ),
                                          const SizedBox(height: 5),
                                          SizedBox(
                                            width: 75,
                                            child: Text(
                                              category.title,
                                              textAlign: TextAlign.center,
                                              maxLines: 2,
                                              overflow: TextOverflow.ellipsis,
                                              style: TextStyle(
                                                fontSize: 14,
                                                fontWeight: FontWeight.bold,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  );
                                },
                              ),
                            ),
                          SizedBox(height: 20),
                          
                          // Section: Menu Sáng Hôm Nay
                          if (!isLoadingMenus && breakfastProducts.isNotEmpty) ...[
                            Row(
                              children: [
                                Icon(Icons.wb_sunny, color: Colors.orange, size: 28),
                                SizedBox(width: 8),
                                Text(
                                  "Menu Sáng Hôm Nay",
                                  style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
                                ),
                                Spacer(),
                                Container(
                                  padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: Colors.orange.shade100,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Text(
                                    '${breakfastProducts.length} món',
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Colors.orange.shade900,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            SizedBox(height: 12),
                            SizedBox(
                              height: 280,
                              child: ListView.builder(
                                scrollDirection: Axis.horizontal,
                                physics: BouncingScrollPhysics(),
                                itemCount: breakfastProducts.length,
                                padding: EdgeInsets.only(right: 20),
                                itemBuilder: (context, index) {
                                  final product = breakfastProducts[index];
                                  return Container(
                                    width: 160,
                                    margin: EdgeInsets.only(right: 15),
                                    child: ProductCard(
                                      product: product,
                                      onReturned: () {
                                        _loadRecentlyViewed();
                                        _loadMenus(); // Reload menu khi quay lại
                                      },
                                      showMenuBadge: true,
                                    ),
                                  );
                                },
                              ),
                            ),
                            SizedBox(height: 20),
                          ],
                          
                          // Section: Menu Trưa Hôm Nay
                          if (!isLoadingMenus && lunchProducts.isNotEmpty) ...[
                            Row(
                              children: [
                                Icon(Icons.lunch_dining, color: Colors.green, size: 28),
                                SizedBox(width: 8),
                                Text(
                                  "Menu Trưa Hôm Nay",
                                  style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
                                ),
                                Spacer(),
                                Container(
                                  padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: Colors.green.shade100,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Text(
                                    '${lunchProducts.length} món',
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Colors.green.shade900,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            SizedBox(height: 12),
                            SizedBox(
                              height: 280,
                              child: ListView.builder(
                                scrollDirection: Axis.horizontal,
                                physics: BouncingScrollPhysics(),
                                itemCount: lunchProducts.length,
                                padding: EdgeInsets.only(right: 20),
                                itemBuilder: (context, index) {
                                  final product = lunchProducts[index];
                                  return Container(
                                    width: 160,
                                    margin: EdgeInsets.only(right: 15),
                                    child: ProductCard(
                                      product: product,
                                      onReturned: () {
                                        _loadRecentlyViewed();
                                        _loadMenus(); // Reload menu khi quay lại
                                      },
                                      showMenuBadge: true,
                                    ),
                                  );
                                },
                              ),
                            ),
                            SizedBox(height: 20),
                          ],
                          
                          // Section: Menu Sáng Ngày Mai
                          if (!isLoadingMenus && tomorrowBreakfastProducts.isNotEmpty) ...[
                            Row(
                              children: [
                                Icon(Icons.wb_twilight, color: Colors.amber, size: 28),
                                SizedBox(width: 8),
                                Text(
                                  "Menu Sáng Ngày Mai",
                                  style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
                                ),
                                Spacer(),
                                Container(
                                  padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: Colors.amber.shade100,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Text(
                                    '${tomorrowBreakfastProducts.length} món',
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Colors.amber.shade900,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            SizedBox(height: 12),
                            SizedBox(
                              height: 280,
                              child: ListView.builder(
                                scrollDirection: Axis.horizontal,
                                physics: BouncingScrollPhysics(),
                                itemCount: tomorrowBreakfastProducts.length,
                                padding: EdgeInsets.only(right: 20),
                                itemBuilder: (context, index) {
                                  final product = tomorrowBreakfastProducts[index];
                                  return Container(
                                    width: 160,
                                    margin: EdgeInsets.only(right: 15),
                                    child: ProductCard(
                                      product: product,
                                      onReturned: () {
                                        _loadRecentlyViewed();
                                        _loadMenus(); // Reload menu khi quay lại
                                      },
                                      showMenuBadge: true,
                                    ),
                                  );
                                },
                              ),
                            ),
                            SizedBox(height: 20),
                          ],
                          
                          // Section: Menu Trưa Ngày Mai
                          if (!isLoadingMenus && tomorrowLunchProducts.isNotEmpty) ...[
                            Row(
                              children: [
                                Icon(Icons.dinner_dining, color: Colors.teal, size: 28),
                                SizedBox(width: 8),
                                Text(
                                  "Menu Trưa Ngày Mai",
                                  style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
                                ),
                                Spacer(),
                                Container(
                                  padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: Colors.teal.shade100,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Text(
                                    '${tomorrowLunchProducts.length} món',
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Colors.teal.shade900,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            SizedBox(height: 12),
                            SizedBox(
                              height: 280,
                              child: ListView.builder(
                                scrollDirection: Axis.horizontal,
                                physics: BouncingScrollPhysics(),
                                itemCount: tomorrowLunchProducts.length,
                                padding: EdgeInsets.only(right: 20),
                                itemBuilder: (context, index) {
                                  final product = tomorrowLunchProducts[index];
                                  return Container(
                                    width: 160,
                                    margin: EdgeInsets.only(right: 15),
                                    child: ProductCard(
                                      product: product,
                                      onReturned: () {
                                        _loadRecentlyViewed();
                                        _loadMenus(); // Reload menu khi quay lại
                                      },
                                      showMenuBadge: true,
                                    ),
                                  );
                                },
                              ),
                            ),
                            SizedBox(height: 20),
                          ],
                          
                          // Section: Sản phẩm xem gần đây (chỉ hiện khi chưa lọc category)
                          if (selectedIndex == 0 && recentlyViewedProducts.isNotEmpty) ...[
                            Row(
                              children: [
                                Icon(Icons.history, color: Colors.deepOrange, size: 28),
                                SizedBox(width: 8),
                                Text(
                                  "Xem gần đây",
                                  style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
                                ),
                                Spacer(),
                                Icon(Icons.arrow_forward_ios, size: 16, color: Colors.grey[400]),
                              ],
                            ),
                            SizedBox(height: 12),
                            SizedBox(
                              height: 280,
                              child: ListView.builder(
                                scrollDirection: Axis.horizontal,
                                physics: BouncingScrollPhysics(),
                                itemCount: recentlyViewedProducts.length,
                                padding: EdgeInsets.only(right: 20),
                                itemBuilder: (context, index) {
                                  final product = recentlyViewedProducts[index];
                                  return Container(
                                    width: 160,
                                    margin: EdgeInsets.only(right: 15),
                                    child: ProductCard(
                                      product: product,
                                      onReturned: _loadRecentlyViewed,
                                    ),
                                  );
                                },
                              ),
                            ),
                            SizedBox(height: 25),
                          ],
                          
                          // Section: Sản phẩm khuyến mãi (chỉ hiện khi chưa lọc category)
                          if (selectedIndex == 0 && discountedProducts.isNotEmpty) ...[
                            Container(
                              padding: EdgeInsets.all(15),
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  colors: [Colors.red.shade50, Colors.orange.shade50],
                                  begin: Alignment.topLeft,
                                  end: Alignment.bottomRight,
                                ),
                                borderRadius: BorderRadius.circular(15),
                              ),
                              child: Column(
                                children: [
                                  Row(
                                    children: [
                                      Icon(Icons.local_fire_department, color: Colors.red, size: 30),
                                      SizedBox(width: 8),
                                      Text(
                                        "Đang khuyến mãi",
                                        style: TextStyle(
                                          fontSize: 22,
                                          fontWeight: FontWeight.w800,
                                          color: Colors.red.shade700,
                                        ),
                                      ),
                                      Spacer(),
                                      Container(
                                        padding: EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                                        decoration: BoxDecoration(
                                          color: Colors.red,
                                          borderRadius: BorderRadius.circular(20),
                                        ),
                                        child: Text(
                                          "HOT",
                                          style: TextStyle(
                                            color: Colors.white,
                                            fontWeight: FontWeight.bold,
                                            fontSize: 12,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  SizedBox(height: 12),
                                  SizedBox(
                                    height: 280,
                                    child: ListView.builder(
                                      scrollDirection: Axis.horizontal,
                                      physics: BouncingScrollPhysics(),
                                      itemCount: discountedProducts.length,
                                      padding: EdgeInsets.only(right: 20),
                                      itemBuilder: (context, index) {
                                        final product = discountedProducts[index];
                                        return Container(
                                          width: 160,
                                          margin: EdgeInsets.only(right: 15),
                                          child: Stack(
                                            children: [
                                              ProductCard(
                                                product: product,
                                                onReturned: _loadRecentlyViewed,
                                              ),
                                              // Discount badge
                                              if (product.discount != null && product.discount! > 0)
                                                Positioned(
                                                  top: 8,
                                                  right: 8,
                                                  child: Container(
                                                    padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                                    decoration: BoxDecoration(
                                                      color: Colors.red,
                                                      borderRadius: BorderRadius.circular(8),
                                                      boxShadow: [
                                                        BoxShadow(
                                                          color: Colors.red.withOpacity(0.4),
                                                          blurRadius: 4,
                                                          offset: Offset(0, 2),
                                                        ),
                                                      ],
                                                    ),
                                                    child: Text(
                                                      '-${product.discount}%',
                                                      style: TextStyle(
                                                        color: Colors.white,
                                                        fontWeight: FontWeight.bold,
                                                        fontSize: 12,
                                                      ),
                                                    ),
                                                  ),
                                                ),
                                            ],
                                          ),
                                        );
                                      },
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            SizedBox(height: 15),
                          ],
                          
                          Text(
                            searchQuery.isNotEmpty 
                                ? "Kết quả tìm kiếm: \"$searchQuery\""
                                : "Đặc biệt cho bạn",
                            style: TextStyle(fontSize: 25, fontWeight: FontWeight.w800),
                          ),
                          SizedBox(height: 10),
                          isSearching
                              ? Center(
                                  child: Padding(
                                    padding: EdgeInsets.all(40),
                                    child: Column(
                                      children: [
                                        CircularProgressIndicator(),
                                        SizedBox(height: 16),
                                        Text(
                                          'Đang tìm kiếm...',
                                          style: TextStyle(fontSize: 16, color: Colors.grey),
                                        ),
                                      ],
                                    ),
                                  ),
                                )
                              : filteredProducts.isEmpty
                                  ? Center(
                                      child: Padding(
                                        padding: EdgeInsets.all(40),
                                        child: Column(
                                          children: [
                                            Icon(Icons.search_off, size: 60, color: Colors.grey[400]),
                                            SizedBox(height: 16),
                                            Text(
                                              searchQuery.isNotEmpty
                                                  ? 'Không tìm thấy sản phẩm nào với từ khóa "$searchQuery"'
                                                  : 'Không có sản phẩm nào',
                                              textAlign: TextAlign.center,
                                              style: TextStyle(fontSize: 16, color: Colors.grey),
                                            ),
                                          ],
                                        ),
                                      ),
                                    )
                                  : GridView.builder(
                                  physics: const NeverScrollableScrollPhysics(),
                                  shrinkWrap: true,
                                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                                    crossAxisCount: 2,
                                    childAspectRatio: 0.78,
                                    crossAxisSpacing: 20,
                                    mainAxisSpacing: 20,
                                  ),
                                  itemCount: filteredProducts.length > 4 ? 4 : filteredProducts.length,
                                  itemBuilder: (context, index) {
                                    return ProductCard(
                                      product: filteredProducts[index],
                                      onReturned: _loadRecentlyViewed,
                                    );
                                  },
                                ),
                        ],
                      ),
                    ),
                  ),
                ),
    );
  }
}
