### 1. Thuật Toán Tạo Session ID
```javascript
// Sử dụng UUID v4 để tạo ID unique
import { v4 as uuidv4 } from 'uuid';

function createSessionId() {
  return uuidv4(); // VD: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```
### 2. Thuật Toán Phân Tích Keyword (Bot)
```javascript
const autoReplies = {
  'đơn hàng': 'Bạn vui lòng cung cấp mã đơn hàng...',
  'giao hàng': 'Phí giao hàng: 15k-30k...',
  'đổi trả': 'Chính sách đổi trả trong 24h...',
  'giảm giá': 'Mã giảm 10%: FOOD10',
  'thanh toán': 'Hỗ trợ: COD, Chuyển khoản, Thẻ',
  'giờ': 'Shop hoạt động 8:00 - 22:00'
};

function getBotReply(userMessage) {
  // Bước 1: Chuyển về lowercase để so sánh
  const lowerMessage = userMessage.toLowerCase();
  
  // Bước 2: Duyệt qua từng keyword
  for (const [keyword, reply] of Object.entries(autoReplies)) {
    // Bước 3: Kiểm tra keyword có trong message không
    if (lowerMessage.includes(keyword)) {
      return reply; // Trả về câu trả lời tương ứng
    }
  }
  
  // Bước 4: Không tìm thấy keyword → không trả lời
  return null;
}
```

### 3. Thuật Toán Sắp Xếp Chat (Admin)
```javascript
function sortChats(chats) {
  return chats.sort((a, b) => {
    // Bước 1: Ưu tiên theo status
    const statusPriority = {
      'waiting': 1,   // Đang chờ (cao nhất)
      'active': 2,    // Đang xử lý
      'closed': 3     // Đã đóng (thấp nhất)
    };
    const priorityA = statusPriority[a.status] || 2;
    const priorityB = statusPriority[b.status] || 2;
    
    if (priorityA !== priorityB) {
      return priorityA - priorityB; // Sắp xếp theo priority
    }
    // Bước 2: Cùng status → sắp xếp theo unread
    if (a.unreadByAdmin !== b.unreadByAdmin) {
      return b.unreadByAdmin - a.unreadByAdmin; // Nhiều unread lên trước
    }
    // Bước 3: Sắp xếp theo thời gian tin nhắn cuối
    return new Date(b.lastMessage) - new Date(a.lastMessage);
  });
}
```

### 4. Thuật Toán Typing Indicator
```javascript
let typingTimeout = null;
function handleTyping(sessionId, sender) {
  // Bước 1: Emit event "typing" ngay lập tức
  socket.emit('typing', { sessionId, sender });
  
  // Bước 2: Clear timeout cũ (nếu có)
  if (typingTimeout) {
    clearTimeout(typingTimeout);
  }
  // Bước 3: Set timeout mới (2 giây)
  typingTimeout = setTimeout(() => {
    // Sau 2 giây không gõ → ẩn typing indicator
    socket.emit('stop_typing', { sessionId, sender });
  }, 2000);
}

// Khi nhận event "typing"
socket.on('typing', (data) => {
  if (data.sender === 'admin') {
    setIsTyping(true); // Hiển thị "Admin đang gõ..."
    
    // Tự động ẩn sau 2 giây
    setTimeout(() => {
      setIsTyping(false);
    }, 2000);
  }
});
```

### 5. Thuật Toán Đếm Unread Messages

```javascript
function updateUnreadCount(chat, newMessage) {
  // Bước 1: Kiểm tra sender
  if (newMessage.sender === 'user') {
    // User gửi → tăng unreadByAdmin
    chat.unreadByAdmin += 1;
  } else if (newMessage.sender === 'admin') {
    // Admin gửi → tăng unreadByUser
    chat.unreadByUser += 1;
  }
  // Bước 2: Lưu vào database
  await chat.save();
  
  // Bước 3: Emit event để update UI
  io.to('admins').emit('chat_updated', chat);
}

// Khi user/admin đọc tin nhắn
function markAsRead(sessionId, reader) {
  if (reader === 'admin') {
    // Admin đọc → reset unreadByAdmin
    await chatModel.findOneAndUpdate(
      { sessionId },
      { unreadByAdmin: 0 }
    );
  } else if (reader === 'user') {
    // User đọc → reset unreadByUser
    await chatModel.findOneAndUpdate(
      { sessionId },
      { unreadByUser: 0 }
    );
  }
}


**Công nghệ sử dụng**:
- Frontend: React, Socket.IO Client
- Backend: Node.js, Express, Socket.IO Server
- Database: MongoDB
- Realtime: Socket.IO (WebSocket)

---

