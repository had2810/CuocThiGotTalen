import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'admin/screens/admin_dashboard.dart';

void main() {
  runApp(const AdminApp());
}

class AdminApp extends StatelessWidget {
  const AdminApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'Food Ordering Admin',
      theme: ThemeData(
        primarySwatch: Colors.orange,
        textTheme: GoogleFonts.mulishTextTheme(),
        useMaterial3: true,
      ),
      home: const AdminDashboard(),
    );
  }
}
