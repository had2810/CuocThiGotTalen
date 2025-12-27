# Real-time Updates - Hướng dẫn sử dụng

## Tổng quan
Hệ thống đã được cập nhật để hỗ trợ **real-time updates** cho:
- ✅ **Điểm tích lũy**: Tự động cập nhật khi nhận điểm từ đơn hàng
- ✅ **Thông báo**: Hiển thị ngay lập tức khi có thông báo mới

## Cách hoạt động

### Backend (Node.js + Socket.IO)

#### 1. Socket Events được emit khi:

**Cập nhật điểm tích lũy:**
```javascript
// Trong orderService.js
io.to(`user_${userId}`).emit("points_updated", {
  points: totalPoints,      // Tổng điểm hiện tại
  pointsAdded: pointsAdded  // Điểm vừa nhận
});
```

**Thông báo mới:**
```javascript
// Trong notificationService.js
io.to(`user_${userId}`).emit("new_notification", {
  notification: {...},    // Chi tiết thông báo
  unreadCount: count     // Số thông báo chưa đọc
});
```

#### 2. User join room cá nhân:
```javascript
// Client emit khi connect
socket.emit('join_user_room', { userId: 'user_id' });
```

### Frontend (Flutter)

#### 1. SocketService
File: `lib/services/socket_service.dart`

Khởi tạo socket và lắng nghe events:
```dart
// Khởi tạo (tự động trong LoginScreen)
await SocketService.initSocket();

// Lắng nghe cập nhật điểm
SocketService.listenPointsUpdate((data) {
  print('Nhận ${data['pointsAdded']} điểm');
  print('Tổng: ${data['points']} điểm');
});

// Lắng nghe thông báo mới
SocketService.listenNewNotification((data) {
  print('Thông báo: ${data['notification']['title']}');
  print('Chưa đọc: ${data['unreadCount']}');
});
```

#### 2. Providers

**UserProvider** - Tự động cập nhật điểm:
```dart
// Tự động lắng nghe và update state
class UserProvider extends ChangeNotifier {
  void _initSocketListeners() {
    SocketService.listenPointsUpdate((data) {
      _currentUser.loyaltyPoints = data['points'];
      notifyListeners(); // UI tự động rebuild
    });
  }
}
```

**NotificationProvider** - Quản lý thông báo:
```dart
// Tự động nhận và hiển thị thông báo mới
class NotificationProvider extends ChangeNotifier {
  void _initSocketListeners() {
    SocketService.listenNewNotification((data) {
      _unreadCount = data['unreadCount'];
      _notifications.insert(0, data['notification']);
      notifyListeners(); // UI tự động rebuild
    });
  }
}
```

#### 3. UI tự động cập nhật

**Profile Screen** - Hiển thị điểm real-time:
```dart
// Sử dụng Provider.of với listen: true
final userProvider = Provider.of<UserProvider>(context, listen: true);
final user = userProvider.currentUser;

// UI tự động rebuild khi points thay đổi
Text('${user?.loyaltyPoints ?? 0} điểm')
```

## Luồng hoạt động

### Khi user nhận điểm tích lũy:

1. **Backend**: Admin quét QR hoặc đơn hàng được giao
2. **orderService**: Cộng điểm vào database
3. **Socket.IO**: Emit event `points_updated` đến room `user_${userId}`
4. **Flutter SocketService**: Nhận event
5. **UserProvider**: Cập nhật `_currentUser.loyaltyPoints`
6. **UserProvider**: Gọi `notifyListeners()`
7. **Profile UI**: Tự động rebuild với điểm mới
8. **User thấy**: Điểm tích lũy cập nhật ngay lập tức ✨

### Khi có thông báo mới:

1. **Backend**: Tạo thông báo (order confirmed, points added, etc.)
2. **notificationService**: Lưu vào database
3. **Socket.IO**: Emit event `new_notification` đến room `user_${userId}`
4. **Flutter SocketService**: Nhận event
5. **NotificationProvider**: Thêm notification vào list, cập nhật unreadCount
6. **NotificationProvider**: Gọi `notifyListeners()`
7. **UI**: Badge thông báo hiển thị số mới
8. **User thấy**: Thông báo mới ngay lập tức 🔔

## Test real-time updates

### Test điểm tích lũy:

1. Đăng nhập vào app
2. Mở màn hình Profile (xem điểm hiện tại)
3. Tạo đơn hàng và thanh toán
4. Admin quét QR code hoặc cập nhật trạng thái "Delivered"
5. ✨ **Màn hình Profile tự động cập nhật điểm mới** (không cần reload)

### Test thông báo:

1. Đăng nhập vào app
2. Để app chạy ở background hoặc màn hình khác
3. Tạo sự kiện tạo thông báo (order confirmed, message, etc.)
4. ✨ **Badge thông báo tăng ngay lập tức**
5. Mở danh sách thông báo để xem chi tiết

## Lưu ý quan trọng

### Socket connection lifecycle:

✅ **Khi đăng nhập**: Socket tự động khởi tạo
✅ **Khi logout**: Socket tự động disconnect
✅ **Khi app đóng**: Socket tự động reconnect khi mở lại
✅ **Khi mất mạng**: Socket tự động reconnect khi có mạng

### Debug:

Kiểm tra console logs:
```
Backend:
🔌 New client connected: socket_id
✅ User user_id joined personal room
📡 Sent points update to user user_id
📬 Notification sent to user user_id

Frontend:
🔌 Connecting to socket: http://...
✅ Socket connected
💰 Received points update in provider: {...}
✅ Points updated to: 150 (+10)
📬 Received new notification in provider: {...}
```

### Troubleshooting:

**Không nhận được update?**
1. Kiểm tra socket đã connect chưa
2. Kiểm tra userId đúng chưa
3. Kiểm tra đã join room `user_${userId}` chưa
4. Kiểm tra logs ở cả backend và frontend

**Update chậm?**
1. Kiểm tra network connection
2. Kiểm tra backend có emit event không
3. Kiểm tra Provider có `notifyListeners()` không

## Lợi ích

✅ **Trải nghiệm người dùng tốt hơn**: Không cần reload trang
✅ **Real-time**: Cập nhật ngay lập tức
✅ **Hiệu quả**: Chỉ update khi có thay đổi
✅ **Scalable**: Dễ mở rộng cho các features khác
✅ **Reliable**: Tự động reconnect khi mất kết nối

## Mở rộng

Có thể dễ dàng thêm real-time cho:
- Order status updates
- Chat messages (đã có)
- Promotion notifications
- Stock updates
- Live tracking

Chỉ cần:
1. Backend emit event tương tự
2. Frontend tạo listener trong SocketService
3. Provider xử lý và notifyListeners()
4. UI tự động update!
