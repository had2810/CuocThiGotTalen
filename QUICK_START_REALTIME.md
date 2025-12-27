# 📱 Quick Start - Real-time trên Máy Thật

## 🚀 Cách nhanh nhất (2 phút)

### Bước 1: Config URL
```dart
// file: lib/services/api_config.dart

static const String baseUrl = "https://your-ngrok-url.ngrok-free.dev";
static const String socketUrl = "https://your-ngrok-url.ngrok-free.dev"; 
// ⚠️ Dùng HTTPS cho ngrok, không phải WSS
```

### Bước 2: Rebuild
```bash
flutter clean
flutter run
```

### Bước 3: Test
1. Đăng nhập vào app
2. Vào Profile
3. Tạo đơn hàng → Quét QR
4. ✨ Điểm tăng ngay lập tức!

---

## 🔍 Check nhanh

### ✅ Backend logs phải thấy:
```
🔌 New client connected: abc123
✅ User 674c7bbb joined personal room
📡 Sent points update to user 674c7bbb
```

### ✅ Flutter logs phải thấy:
```
🔌 Connecting to socket: https://...
✅ Socket connected
💰 Received points update: {points: 150, pointsAdded: 10}
```

---

## ⚠️ Lỗi thường gặp

### Socket không connect?
➡️ Check `socketUrl` phải dùng ngrok URL (HTTPS)
➡️ Rebuild app sau khi đổi URL

### Không nhận update?
➡️ Phải đăng nhập trước
➡️ Check logs "joined personal room"

### Update chậm?
➡️ Ngrok free có thể chậm
➡️ Hoặc dùng WiFi local (đổi IP trong config)

---

## 💡 URLs cho các môi trường

```dart
// Emulator
socketUrl = "http://10.0.2.2:3000"

// Máy thật + ngrok (KHUYẾN NGHỊ)
socketUrl = "https://your-ngrok-url.ngrok-free.dev"

// Máy thật + WiFi local (nhanh nhất)
socketUrl = "http://192.168.1.xxx:3000" // IP máy tính
```

---

## 🎯 Test checklist

- [x] Backend chạy
- [x] Ngrok chạy
- [x] Đổi URL trong api_config.dart
- [x] Flutter clean + rebuild
- [x] Đăng nhập
- [x] Test điểm/thông báo

✨ **DONE!**
