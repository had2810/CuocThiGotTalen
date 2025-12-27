# 🚀 Hướng Dẫn Kết Nối Flutter App với Backend

## 📋 Tổng Quan
Backend: Node.js + Express + MongoDB
Frontend: Flutter

## 🔧 Cài Đặt & Chạy Backend

### 1. Cài đặt dependencies
```bash
cd back_end
npm install
```

### 2. Khởi động MongoDB
Đảm bảo MongoDB đang chạy trên máy:
```bash
# Windows
net start MongoDB

# hoặc chạy mongod
mongod
```

### 3. Chạy backend server
```bash
cd back_end
npm start
```
Server sẽ chạy tại: `http://localhost:3000`

## 📱 Cấu Hình Flutter App

### 1. Cập nhật API URL trong constants.dart

Mở file `front_end/lib/constants.dart` và thay đổi `kApiBaseUrl`:

**Android Emulator:**
```dart
const String kApiBaseUrl = 'http://10.0.2.2:3000';
```

**iOS Simulator:**
```dart
const String kApiBaseUrl = 'http://localhost:3000';
```

**Máy thật (Real Device):**
```dart
const String kApiBaseUrl = 'http://192.168.1.10:3000'; // Thay bằng IP máy tính của bạn
```

### 2. Tìm IP máy tính (cho máy thật)

**Windows:**
```bash
ipconfig
# Tìm dòng IPv4 Address
```

**macOS/Linux:**
```bash
ifconfig
# hoặc
ip addr show
```

### 3. Đảm bảo máy tính và điện thoại cùng mạng WiFi

## 🎯 Sử Dụng API Service

### Import API Service
```dart
import 'package:do_an_lap_trinh_mobile/services/api_service.dart';
import 'package:do_an_lap_trinh_mobile/models/product.dart';
import 'package:do_an_lap_trinh_mobile/models/category.dart';
```

### Khởi tạo
```dart
final ApiService _apiService = ApiService();
```

### Lấy danh sách products
```dart
// Lấy tất cả products
List<Product> products = await _apiService.getProducts();

// Lấy products với phân trang
List<Product> products = await _apiService.getProducts(page: 1, limit: 20);

// Tìm kiếm products
List<Product> products = await _apiService.getProducts(search: 'Phở');

// Lọc theo category
List<Product> products = await _apiService.getProducts(category: 'category_id');
```

### Lấy chi tiết product
```dart
Product product = await _apiService.getProductById('product_id');
```

### Tạo product mới (Admin)
```dart
Product newProduct = await _apiService.createProduct(
  name: 'Phở Bò Tái',
  price: 45000,
  description: 'Phở bò tái nóng hổi, thơm ngon',
  category: 'category_id',
  images: ['https://example.com/pho.jpg'],
);
```

### Cập nhật product (Admin)
```dart
Product updated = await _apiService.updateProduct(
  'product_id',
  {
    'name': 'Phở Bò Đặc Biệt',
    'price': 50000,
  },
);
```

### Xóa product (Admin)
```dart
bool success = await _apiService.deleteProduct('product_id');
```

### Lấy danh sách categories
```dart
List<Category> categories = await _apiService.getCategories();
```

## 📦 API Endpoints

### Products
- `GET /products` - Lấy danh sách products
  - Query params: `page`, `limit`, `category`, `q` (search)
- `GET /products/:id` - Lấy chi tiết product
- `POST /products` - Tạo product mới
- `PUT /products/:id` - Cập nhật product
- `DELETE /products/:id` - Xóa product

### Categories
- `GET /categories` - Lấy danh sách categories
- `GET /categories/:id` - Lấy chi tiết category
- `POST /categories` - Tạo category mới
- `PUT /categories/:id` - Cập nhật category
- `DELETE /categories/:id` - Xóa category

## 🔍 JSON Format

### Product
```json
{
  "name": "Phở Bò Tái",
  "price": 45000,
  "description": "Phở bò tái nóng hổi, thơm ngon",
  "category": "673456789012345678901234",
  "images": [
    "https://example.com/pho-bo.jpg"
  ]
}
```

### Category
```json
{
  "name": "Món Chính",
  "description": "Các món ăn chính",
  "image_url": "https://example.com/category.jpg"
}
```

## ⚠️ Troubleshooting

### Lỗi kết nối
1. Kiểm tra backend đã chạy chưa: `http://localhost:3000/products`
2. Kiểm tra MongoDB đã chạy chưa
3. Kiểm tra IP và port trong constants.dart
4. Kiểm tra firewall có chặn port 3000 không

### Lỗi CORS
- Đã cài và cấu hình cors trong backend ✅
- Nếu vẫn lỗi, kiểm tra lại file `back_end/app.js`

### Android Emulator không kết nối được
- Sử dụng `http://10.0.2.2:3000` thay vì `localhost`

### iOS Simulator không kết nối được
- Sử dụng `http://localhost:3000`

### Máy thật không kết nối được
- Đảm bảo máy tính và điện thoại cùng mạng WiFi
- Tắt firewall hoặc cho phép port 3000
- Sử dụng IP máy tính, không dùng localhost

## 🎨 Ví Dụ Hoàn Chỉnh

Xem file: `front_end/lib/examples/api_usage_example.dart`

## 📝 Ghi Chú
- Backend sử dụng MongoDB với database tên: `DoAnCN`
- Port mặc định: 3000
- CORS đã được enable cho tất cả origins (trong production nên giới hạn)
- Tất cả API trả về format: `{ success: boolean, data: any }`
