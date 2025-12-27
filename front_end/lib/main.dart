import 'package:do_an_lap_trinh_mobile/Provider/cart_provider.dart';
import 'package:do_an_lap_trinh_mobile/Provider/favorite_provider.dart';
import 'package:do_an_lap_trinh_mobile/Provider/user_provider.dart';
import 'package:do_an_lap_trinh_mobile/Provider/chat_provider.dart';
import 'package:do_an_lap_trinh_mobile/Provider/notification_provider.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'screens/login/login_screen.dart';
import 'package:provider/provider.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await dotenv.load(fileName: ".env");
  
  runApp(const MainApp());
}

class MainApp extends StatefulWidget {
  const MainApp({super.key});

  @override
  State<MainApp> createState() => _MainAppState();
}

class _MainAppState extends State<MainApp> {
  @override
  Widget build(BuildContext context) => MultiProvider(
    providers: [
      ChangeNotifierProvider(create: (_) => UserProvider()),
      ChangeNotifierProvider(create: (_) => CartProvider()),
      ChangeNotifierProvider(create: (_) => ChatProvider()),
      ChangeNotifierProvider(create: (_) => NotificationProvider()),
      ChangeNotifierProxyProvider<UserProvider, FavoriteProvider>(
        create: (context) {
          final userProvider = Provider.of<UserProvider>(context, listen: false);
          return FavoriteProvider(userProvider);
        },
        update: (context, userProvider, favoriteProvider) {
          if (favoriteProvider != null) {
            favoriteProvider.update(userProvider);
            return favoriteProvider;
          }
          return FavoriteProvider(userProvider);
        },
      ),
    ],
    child: MaterialApp(
      debugShowCheckedModeBanner: false,
      locale: const Locale('vi'),
      theme: ThemeData(textTheme: GoogleFonts.mulishTextTheme()),
      home: const LoginScreen(),
    ),
  );
}
