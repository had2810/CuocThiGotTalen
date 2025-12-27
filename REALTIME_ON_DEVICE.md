# Hướng dẫn chạy Real-time trên máy thật

## 🎯 TL;DR - Cách nhanh nhất

**Dùng ngrok cho cả HTTP API và Socket.IO** (đã config sẵn) - Hoạt động mọi nơi!

## 📱 3 Cách kết nối máy thật

### ✅ **Cách 1: Dùng ngrok (KHUYẾN NGHỊ)**

**Ưu điểm:**
- ✅ Hoạt động mọi nơi (WiFi khác nhau, 4G, 5G)
- ✅ Không cần biết IP máy tính
- ✅ HTTPS/WSS secure
- ✅ Đã config sẵn trong code

**Bước 1:** Chạy ngrok (đã có)
```bash
# Terminal ngrok
ngrok http 3000
```

**Bước 2:** Copy URL ngrok (ví dụ: `https://abc123.ngrok-free.dev`)

**Bước 3:** Update `api_config.dart`
```dart
static const String baseUrl = "https://abc123.ngrok-free.dev";
static const String socketUrl = "https://abc123.ngrok-free.dev"; // ✅ Đã set
```

**Bước 4:** Rebuild app
```bash
# Terminal dart
flutter run
```

**✨ DONE! Real-time hoạt động ngay!**

---

### ⚡ **Cách 2: Cùng WiFi (nhanh nhất)**

**Ưu điểm:**
- ⚡ Tốc độ nhanh nhất
- 🔒 Bảo mật (local network)

**Nhược điểm:**
- ⚠️ Phải cùng WiFi
- ⚠️ Phải biết IP máy tính
- ⚠️ IP có thể thay đổi

**Bước 1:** Lấy IP máy tính
```powershell
# Windows PowerShell
ipconfig
# Tìm "IPv4 Address" trong WiFi adapter
# Ví dụ: 192.168.1.112
```

**Bước 2:** Update `api_config.dart`
```dart
// Thay YOUR_IP bằng IP máy tính
static const String socketUrl = "http://192.168.1.112:3000";
```

**Bước 3:** Chạy backend KHÔNG qua ngrok
```bash
# Terminal node
cd .\back_end\
npm start
# Backend chạy ở http://localhost:3000
```

**Bước 4:** Update baseUrl (nếu cần)
```dart
static const String baseUrl = "http://192.168.1.112:3000";
```

**Bước 5:** Rebuild app
```bash
flutter run
```

---

### 🔧 **Cách 3: Emulator (dev)**

```dart
static const String socketUrl = "http://10.0.2.2:3000";
```

---

## 🧪 Test Real-time trên máy thật

### Test 1: Socket Connection

**Bước 1:** Mở app trên điện thoại
**Bước 2:** Đăng nhập
**Bước 3:** Xem logs backend:

```bash
# Terminal node - Bạn sẽ thấy:
🔌 New client connected: xyz123
✅ User 674c7bbb5b67e... joined personal room
```

**Bước 4:** Xem logs Flutter:
```bash
# Terminal dart - Bạn sẽ thấy:
🔌 Connecting to socket: https://...
✅ Socket connected
```

✅ **Nếu thấy logs này = Socket đã connect thành công!**

---

### Test 2: Real-time Điểm tích lũy

**Bước 1:** Mở app → Vào Profile → Xem điểm hiện tại
**Bước 2:** Để app chạy ở màn hình Profile
**Bước 3:** Dùng Postman/browser tạo đơn hàng và quét QR
**Bước 4:** 👀 **Xem màn hình điện thoại**

✨ **Điểm tích lũy sẽ tăng ngay lập tức mà KHÔNG cần reload!**

Backend logs:
```
💰 Adding 10 points to user...
📡 Sent points update to user 674c7bbb5b67e...
```

Flutter logs:
```
💰 Received points update in provider: {points: 150, pointsAdded: 10}
✅ Points updated to: 150 (+10)
```

---

### Test 3: Real-time Thông báo

**Bước 1:** Mở app → Để ở màn hình bất kỳ
**Bước 2:** Tạo đơn hàng mới
**Bước 3:** Admin xác nhận đơn hàng
**Bước 4:** 👀 **Xem màn hình điện thoại**

✨ **Badge thông báo sẽ tăng ngay lập tức!**

Backend logs:
```
📬 Notification sent to user 674c7bbb5b67e...
```

Flutter logs:
```
📬 Received new notification in provider: {...}
```

---

## 🐛 Troubleshooting

### ❌ Socket không connect?

**1. Kiểm tra URL trong `api_config.dart`**
```dart
// Dùng ngrok:
static const String socketUrl = "https://your-ngrok-url.ngrok-free.dev";

// KHÔNG dùng http://10.0.2.2 cho máy thật!
```

**2. Kiểm tra ngrok đang chạy**
```bash
# Terminal ngrok phải thấy:
Session Status    online
Forwarding        https://abc123.ngrok-free.dev -> http://localhost:3000
```

**3. Kiểm tra backend đang chạy**
```bash
# Terminal node phải thấy:
Server running on port 3000
Socket.io initialized
```

**4. Rebuild app sau khi đổi URL**
```bash
flutter clean
flutter pub get
flutter run
```

---

### ❌ Không nhận real-time update?

**1. Kiểm tra đã đăng nhập chưa**
- Socket chỉ init sau khi login thành công

**2. Kiểm tra logs**
```bash
# Backend phải thấy:
✅ User [userId] joined personal room

# Flutter phải thấy:
🔌 Initializing socket for real-time updates...
✅ Socket connected
```

**3. Kiểm tra userId**
```bash
# Logs phải khớp userId giữa backend và frontend
```

**4. Test lại từ đầu**
- Logout → Login lại → Test lại

---

### ❌ Update chậm/lag?

**1. Nếu dùng ngrok:**
- Ngrok free có thể chậm
- Nâng cấp ngrok paid hoặc dùng WiFi local

**2. Nếu dùng WiFi:**
- Kiểm tra tín hiệu WiFi
- Đảm bảo không có firewall block port 3000

**3. Kiểm tra 4G/5G**
- Tắt WiFi trên điện thoại
- Bật 4G/5G
- Chỉ hoạt động nếu dùng ngrok

---

## 📊 So sánh 3 cách

| Cách | Tốc độ | Dễ dùng | Hoạt động | Khuyến nghị |
|------|---------|---------|-----------|-------------|
| **Ngrok** | Trung bình | ⭐⭐⭐ | Mọi nơi | ✅ Dev & Demo |
| **WiFi** | ⚡ Nhanh | ⭐⭐ | Cùng WiFi | ✅ Production local |
| **Emulator** | Nhanh | ⭐⭐⭐ | Dev only | 🛠️ Dev only |

---

## 🎬 Demo Real-time

### Kịch bản 1: Khách hàng nhận điểm

1. Khách mở app → Profile
2. Khách đặt hàng → Thanh toán
3. **Khách để app mở ở Profile**
4. Shipper giao hàng → Admin quét QR
5. ✨ **Điểm tăng NGAY trên điện thoại khách** (không reload!)
6. 🔔 **Thông báo "Nhận điểm tích lũy" hiện ra**

### Kịch bản 2: Đơn hàng được xác nhận

1. Khách đặt hàng → Thanh toán
2. **Khách đóng app hoặc dùng app khác**
3. Admin xác nhận đơn hàng
4. ✨ **Badge thông báo tăng NGAY** (1, 2, 3...)
5. Khách mở app → Thấy thông báo mới

---

## ✅ Checklist trước khi test

- [ ] Backend đang chạy (`npm start`)
- [ ] Ngrok đang chạy (nếu dùng ngrok)
- [ ] `api_config.dart` đã đúng URL
- [ ] App đã rebuild sau khi đổi URL
- [ ] Đã đăng nhập vào app
- [ ] Xem logs ở cả backend và Flutter

---

## 🚀 Production Tips

**1. Dùng domain riêng thay vì ngrok**
- Deploy backend lên VPS/Cloud
- Dùng domain như `api.yourapp.com`
- Setup SSL certificate

**2. Tối ưu socket connection**
- Reconnect khi mất mạng ✅ (đã có)
- Heartbeat để duy trì connection
- Handle connection errors gracefully ✅ (đã có)

**3. Security**
- Add authentication cho socket connection
- Validate userId trước khi join room
- Rate limiting cho events

---

## 💡 Kết luận

**Real-time hoạt động hoàn toàn trên máy thật!**

Chỉ cần:
1. ✅ Dùng ngrok URL cho `socketUrl` (đã config)
2. ✅ Rebuild app
3. ✅ Đăng nhập
4. ✨ **Enjoy real-time updates!**

Không cần code thêm gì cả, chỉ cần config đúng URL! 🎉
