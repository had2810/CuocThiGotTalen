# 💬 Chat Features - Thông báo & Trạng thái tin nhắn

## ✨ Tính năng mới

### 1. **Thông báo khi admin gửi tin nhắn**
- ✅ Admin gửi tin nhắn → User nhận notification real-time
- ✅ Notification hiển thị preview tin nhắn (50 ký tự đầu)
- ✅ Click notification → Mở chat

### 2. **Trạng thái tin nhắn (Message Status)**
- ✅ **Sent (Đã gửi)** - Tin nhắn đã gửi lên server
- ✅ **Delivered (Đã nhận)** - Người nhận đã online/nhận được tin nhắn
- ✅ **Seen (Đã xem)** - Người nhận đã mở và xem tin nhắn

---

## 🔧 Backend Implementation

### **Schema Message (đã cập nhật):**

```javascript
{
  status: {
    type: String,
    enum: ["sent", "delivered", "seen"],
    default: "sent"
  },
  deliveredAt: Date,
  seenAt: Date,
  isRead: Boolean
}
```

### **Socket Events:**

#### **1. Send Message (đã có notification):**
```javascript
socket.emit("send_message", {
  conversationId: "...",
  userId: "...",
  message: "Hello",
  senderRole: "admin"
});

// Backend tự động:
// - Gửi notification nếu admin → user
// - Emit "message_delivered" sau 100ms
```

#### **2. Mark as Delivered:**
```javascript
socket.emit("mark_message_delivered", {
  messageId: "...",
  conversationId: "..."
});

// Backend emit lại:
socket.on("message_status_updated", (data) => {
  // { messageId, status: "delivered", deliveredAt }
});
```

#### **3. Mark as Seen:**
```javascript
socket.emit("mark_message_seen", {
  messageId: "...",
  conversationId: "..."
});

// Backend emit lại:
socket.on("message_seen", (data) => {
  // { messageId, seenAt }
});
```

---

## 📱 Flutter Implementation

### **1. Listen notification khi admin nhắn:**

```dart
// Đã có trong NotificationProvider
SocketService.listenNewNotification((data) {
  if (data['notification']['type'] == 'chat') {
    // Hiển thị snackbar hoặc popup
    // Click → Navigate to chat screen
  }
});
```

### **2. Hiển thị trạng thái tin nhắn:**

```dart
// Trong UI message
Widget buildMessageStatus(Message message) {
  if (message.status == 'seen') {
    return Icon(Icons.done_all, color: Colors.blue); // ✓✓ xanh
  } else if (message.status == 'delivered') {
    return Icon(Icons.done_all, color: Colors.grey); // ✓✓ xám
  } else {
    return Icon(Icons.done, color: Colors.grey); // ✓ xám
  }
}
```

### **3. Cập nhật trạng thái khi xem tin nhắn:**

```dart
// Khi user mở chat và xem tin nhắn
void markMessageAsSeen(String messageId) {
  final socket = SocketService.getSocket();
  socket?.emit('mark_message_seen', {
    'messageId': messageId,
    'conversationId': conversationId,
  });
}

// Listen update từ backend
socket?.on('message_seen', (data) {
  // Cập nhật UI: messageId đã được xem
  setState(() {
    messages.firstWhere((m) => m.id == data['messageId'])
      ..status = 'seen'
      ..seenAt = DateTime.parse(data['seenAt']);
  });
});
```

### **4. Auto mark as delivered khi nhận tin nhắn:**

```dart
socket?.on('new_message', (data) {
  final message = Message.fromJson(data);
  
  // Thêm vào danh sách
  setState(() {
    messages.add(message);
  });
  
  // Tự động đánh dấu "delivered" nếu đang mở chat
  if (isChatScreenActive) {
    socket?.emit('mark_message_delivered', {
      'messageId': message.id,
      'conversationId': conversationId,
    });
  }
});
```

---

## 🎯 User Flow

### **Khi admin gửi tin nhắn:**

1. **Admin:** Gõ tin nhắn → Nhấn gửi
2. **Backend:** 
   - Lưu message với status = "sent"
   - Emit "new_message" → User
   - Tạo notification → User
   - Emit "new_notification" → User
3. **User App:**
   - Nhận tin nhắn real-time (nếu đang mở chat)
   - Nhận notification (hiển thị badge/popup)
   - Auto emit "mark_message_delivered"
4. **Backend:** Update status = "delivered"
5. **Admin:** Thấy ✓✓ (xám) - delivered
6. **User:** Mở chat → Xem tin nhắn
7. **User App:** Emit "mark_message_seen"
8. **Backend:** Update status = "seen"
9. **Admin:** Thấy ✓✓ (xanh) - seen

---

## 🔔 Notification Flow

### **Admin gửi tin nhắn:**

```
Backend:
📨 Message sent in conversation 123
📬 Chat notification sent to user 456
📡 Sent notification to user 456: Tin nhắn mới từ Admin

Flutter (User):
📬 Received new notification: {
  title: "Tin nhắn mới từ Admin",
  message: "Chào bạn, đơn hàng của bạn...",
  type: "chat"
}
```

### **User click notification:**

```dart
onNotificationClick(notification) {
  if (notification.type == 'chat') {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ChatScreen(
          conversationId: notification.relatedData['conversationId']
        )
      )
    );
  }
}
```

---

## 📊 Message Status Icons

| Status | Icon | Color | Meaning |
|--------|------|-------|---------|
| sent | ✓ | Grey | Đã gửi lên server |
| delivered | ✓✓ | Grey | Người nhận đã online |
| seen | ✓✓ | Blue | Người nhận đã xem |

---

## 🧪 Test

### **Test notification:**

1. Admin mở chat với user
2. Admin gửi tin nhắn "Hello"
3. **Check backend logs:**
   ```
   📨 Message sent in conversation...
   📬 Chat notification sent to user...
   ```
4. **Check Flutter logs:**
   ```
   📬 Received new notification in provider: {...}
   ```
5. User app hiển thị notification badge

### **Test status:**

1. **Sent:** Admin gửi → Thấy ✓
2. **Delivered:** User online → Thấy ✓✓ (xám)
3. **Seen:** User mở chat → Thấy ✓✓ (xanh)

---

## 💡 Tips

### **Tối ưu:**

- Chỉ gửi notification nếu user **KHÔNG** đang mở chat
- Auto mark seen khi user scroll đến message
- Debounce mark seen để tránh spam

### **UX tốt:**

- Vibrate khi nhận tin nhắn
- Sound notification (optional)
- Badge count trên icon chat
- Preview tin nhắn trong notification

---

## ✅ Checklist Implementation

Backend:
- [x] Thêm status, deliveredAt, seenAt vào Message schema
- [x] Gửi notification khi admin nhắn user
- [x] Socket event: mark_message_delivered
- [x] Socket event: mark_message_seen
- [x] Auto emit message_delivered sau khi gửi

Frontend (cần implement):
- [ ] Listen new_notification cho chat
- [ ] Hiển thị message status icons
- [ ] Mark delivered khi nhận tin nhắn
- [ ] Mark seen khi user xem tin nhắn
- [ ] Click notification → Open chat
- [ ] Badge count cho unread messages

---

**Ready to implement! Backend đã xong, giờ chỉ cần code Flutter UI!** 🚀
