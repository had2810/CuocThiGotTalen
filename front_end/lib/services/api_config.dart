// Base API configuration
class ApiConfig {
  // HTTP API - QUAN TRỌNG: Phải dùng HTTP (không phải HTTPS) cho local development
  // - Emulator: dùng "http://10.0.2.2:3000"
  // - Máy thật cùng WiFi: dùng "http://192.168.x.x:3000" (IP máy tính)
  // - Máy thật qua ngrok: dùng ngrok HTTPS URL (khuyến nghị)
  
  // Option 1: Emulator (Android Studio/Genymotion)
  // static const String baseUrl = "https://lizabeth-unblended-brightly.ngrok-free.dev";
    static const String baseUrl = "http://10.0.2.2:3000";

  
  // Option 2: Máy thật cùng WiFi (uncomment và thay IP)
  // static const String baseUrl = "http://192.168.1.217:3000";
  
  // Option 3: Ngrok (cho cả emulator và máy thật)
  // static const String baseUrl = "https://ee304ecd49c3.ngrok-free.app";
  
  // Socket.IO URL - PHẢI GIỐNG baseUrl
  // static const String socketUrl = "https://lizabeth-unblended-brightly.ngrok-free.dev";
  // static const String socketUrl = "http://192.168.1.217:3000"; // Máy thật cùng WiFi
  static const String socketUrl = "http://10.0.2.2:3000"; // Ngrok
  
  static const Map<String, String> headers = {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  };
}
