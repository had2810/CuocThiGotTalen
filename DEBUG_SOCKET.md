# 🔍 Debug Real-time Socket Connection

## Vấn đề hiện tại

Từ logs backend của bạn, tôi **KHÔNG THẤY** dòng:
```
✅ User ... joined personal room
```

Điều này có nghĩa **socket chưa kết nối hoặc event `join_user_room` không được gửi**.

---

## ✅ Những gì đã fix

### 1. **Thêm logging chi tiết**

**Backend (`socket.js`):**
- ✅ Log khi nhận event `join_user_room`
- ✅ Log transport type (websocket/polling)
- ✅ Log danh sách rooms
- ✅ Emit confirmation `room_joined`

**Frontend (`socket_service.dart`):**
- ✅ Log chi tiết khi connect
- ✅ Log khi emit `join_user_room`
- ✅ Listen confirmation `room_joined`
- ✅ Thêm `polling` fallback (quan trọng cho ngrok!)

### 2. **Thêm polling transport**

```dart
// TRƯỚC (chỉ websocket - có thể bị chặn bởi ngrok)
.setTransports(['websocket'])

// SAU (websocket + polling fallback)
.setTransports(['websocket', 'polling'])
```

---

## 🧪 Bây giờ test lại

### Bước 1: Restart backend
```bash
# Terminal node
# Ctrl+C để dừng
npm start
```

### Bước 2: Rebuild Flutter app
```bash
# Terminal dart
flutter clean
flutter run
```

### Bước 3: Đăng nhập và xem logs

**✅ Flutter logs phải thấy:**
```
🔌 Connecting to socket: https://...
👤 User ID: 691d691a17ce65214c05519b
✅ Socket connected successfully!
📡 Joining user room: user_691d691a17ce65214c05519b
📤 Emitted join_user_room event
✅✅ Room join confirmed: {userId: ..., room: user_..., message: ...}
```

**✅ Backend logs phải thấy:**
```
🔌 New client connected: abc123
   Transport: websocket (hoặc polling)
📥 Received join_user_room event for userId: 691d691a17ce65214c05519b
✅ User 691d691a17ce65214c05519b joined personal room user_691d691a17ce65214c05519b
   Current rooms: [ 'abc123', 'user_691d691a17ce65214c05519b' ]
```

### Bước 4: Test real-time (QUAN TRỌNG!)

**Sau khi thấy logs trên, test ngay:**

1. Mở app → Vào Profile
2. Tạo đơn hàng → Thanh toán
3. Admin xác nhận/giao hàng

**✅ Backend logs phải thấy:**
```
📡 Sent points update to user 691d691a17ce65214c05519b
📬 Notification sent to user 691d691a17ce65214c05519b: ...
```

**✅ Flutter logs phải thấy:**
```
💰 Received points update in provider: {points: 150, pointsAdded: 10}
✅ Points updated to: 150 (+10)
📬 Received new notification in provider: {...}
```

**✅ UI phải thấy:**
- Điểm tăng ngay lập tức
- Badge thông báo tăng

---

## ❌ Nếu vẫn không hoạt động

### Kiểm tra 1: Socket có connect không?

**Nếu KHÔNG thấy "✅ Socket connected":**

→ Vấn đề: ngrok không hỗ trợ WebSocket

**Giải pháp:**
```dart
// api_config.dart
// Dùng local IP thay vì ngrok cho socket
static const String socketUrl = "http://192.168.1.112:3000"; // IP máy tính
```

Sau đó:
1. Tắt ngrok
2. Backend chạy trực tiếp (không qua ngrok)
3. Điện thoại và máy tính cùng WiFi
4. Rebuild app

### Kiểm tra 2: Transport type

**Nếu thấy "Transport: polling":**

→ OK, fallback hoạt động!

**Nếu thấy "Transport: websocket":**

→ Perfect!

### Kiểm tra 3: Event có gửi không?

**Nếu KHÔNG thấy "📤 Emitted join_user_room event":**

→ Vấn đề: Socket chưa connect khi emit

**Giải pháp:** Đợi socket connect rồi mới emit

```dart
// Thêm delay nhỏ
_socket!.onConnect((_) async {
  print('✅ Socket connected successfully!');
  await Future.delayed(Duration(milliseconds: 500)); // Đợi chút
  _socket!.emit('join_user_room', {'userId': _currentUserId});
});
```

---

## 🎯 Checklist Debug

Khi test, check từng bước:

- [ ] Backend chạy và thấy "Socket.io initialized"
- [ ] App rebuild sau khi đổi code
- [ ] Đăng nhập vào app
- [ ] Flutter logs: "🔌 Connecting to socket"
- [ ] Flutter logs: "✅ Socket connected"
- [ ] Flutter logs: "📤 Emitted join_user_room"
- [ ] Backend logs: "📥 Received join_user_room"
- [ ] Backend logs: "✅ User ... joined personal room"
- [ ] Flutter logs: "✅✅ Room join confirmed"
- [ ] Test tạo đơn hàng
- [ ] Backend logs: "📡 Sent points update"
- [ ] Flutter logs: "💰 Received points update"
- [ ] UI update ngay lập tức

---

## 💡 Giải pháp cuối cùng (nếu ngrok không work)

**Dùng local IP cho socket, ngrok cho API:**

```dart
// api_config.dart
static const String baseUrl = "https://your-ngrok-url.ngrok-free.dev";
static const String socketUrl = "http://192.168.1.112:3000"; // Local IP
```

**Lưu ý:**
- Điện thoại và máy tính phải cùng WiFi
- Thay `192.168.1.112` bằng IP máy tính của bạn
- Chạy backend KHÔNG qua ngrok (trực tiếp port 3000)

---

## 📊 So sánh các trường hợp

| Trường hợp | baseUrl | socketUrl | Hoạt động |
|------------|---------|-----------|-----------|
| Ngrok + WebSocket | ngrok | ngrok | ✅ Nếu ngrok support WS |
| Ngrok + Polling | ngrok | ngrok | ✅ Luôn work (đã fix) |
| Local WiFi | local IP | local IP | ✅ Nhanh nhất |
| Hybrid | ngrok | local IP | ✅ API từ xa, Socket local |

---

## 🚀 Test ngay!

Rebuild app và đăng nhập, xem logs chi tiết sẽ biết vấn đề ở đâu!
