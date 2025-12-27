// Simple storage service using in-memory storage
// TODO: Replace with SharedPreferences or secure storage for production
class StorageService {
  static final StorageService _instance = StorageService._internal();
  factory StorageService() => _instance;
  StorageService._internal();

  String? _token;
  Map<String, dynamic>? _user;

  // Token management
  Future<void> saveToken(String token) async {
    _token = token;
    // TODO: Save to SharedPreferences
    // final prefs = await SharedPreferences.getInstance();
    // await prefs.setString('token', token);
  }

  Future<String?> getToken() async {
    if (_token != null) return _token;
    // TODO: Load from SharedPreferences
    // final prefs = await SharedPreferences.getInstance();
    // return prefs.getString('token');
    return null;
  }

  Future<void> clearToken() async {
    _token = null;
    _user = null;
    // TODO: Clear from SharedPreferences
    // final prefs = await SharedPreferences.getInstance();
    // await prefs.remove('token');
    // await prefs.remove('user');
  }

  // User management
  Future<void> saveUser(Map<String, dynamic> user) async {
    _user = user;
    // TODO: Save to SharedPreferences
  }

  Future<Map<String, dynamic>?> getUser() async {
    if (_user != null) return _user;
    // TODO: Load from SharedPreferences
    return null;
  }
}

