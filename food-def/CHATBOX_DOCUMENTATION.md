## 🎯 TỔNG QUAN HỆ THỐNG

### Đặc Điểm Chính
- **Realtime**: Sử dụng Socket.IO để chat thời gian thực
- **Bot Tự Động**: Trả lời tự động khi admin offline
- **Đa Phương Tiện**: Hỗ trợ text, hình ảnh, product cards, vouchers, order info
- **Quản Lý Session**: Mỗi user có một session chat riêng
- **Đánh Giá**: User có thể đánh giá chất lượng hỗ trợ


## 🏗️ KIẾN TRÚC HỆ THỐNG

### 1. Frontend (User Side)
**File**: `food-def/frontend/src/components/ChatBox/ChatBox.jsx`

**Thành Phần**:
```
ChatBox Component
├── Chat Icon (💬) - Nút mở chat
├── Chat Window
│   ├── Header (Thông tin admin, trạng thái online)
│   ├── Messages Area (Hiển thị tin nhắn)
│   ├── Quick Replies (Câu trả lời nhanh)
│   ├── Order Picker (Chọn đơn hàng để gửi)
│   ├── Rating Modal (Đánh giá sau khi đóng chat)
│   └── Input Area (Nhập tin nhắn, gửi đơn hàng)

### 2. Frontend (Admin Side)
**File**: `food-def/admin/src/pages/ChatSupport/ChatSupport.jsx`

**Thành Phần**:
```
ChatSupport Page
├── Header (Thống kê: đang chờ, đang xử lý, đã đóng)
├── Chat List (Danh sách các cuộc hội thoại)
├── Chat Window (Tin nhắn với user)
└── Info Panel
    ├── Thông tin khách hàng
    ├── Trạng thái chat
    ├── Gửi sản phẩm
    ├── Gửi voucher
    └── Đóng chat
```

### 3. Backend
**Files**:
- `food-def/backend/server.js` - Socket.IO server
- `food-def/backend/controllers/chatController.js` - API controllers
- `food-def/backend/models/chatModel.js` - Database schema

---

## 🧮 THUẬT TOÁN CHI TIẾT

### 1. Thuật Toán Tạo Session ID

```javascript
// Sử dụng UUID v4 để tạo ID unique
import { v4 as uuidv4 } from 'uuid';

function createSessionId() {
  return uuidv4(); // VD: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```

**Đặc điểm**:
- Unique: Không trùng lặp
- Random: Không đoán được
- Persistent: Lưu trong localStorage để user quay lại vẫn giữ chat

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

**Ví dụ**:
- Input: "Tôi muốn hỏi về đơn hàng"
- Process: "tôi muốn hỏi về đơn hàng".includes("đơn hàng") → true
- Output: "Bạn vui lòng cung cấp mã đơn hàng..."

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

**Kết quả**:
1. Chat đang chờ (waiting) + có tin nhắn mới
2. Chat đang chờ (waiting) + không có tin nhắn mới
3. Chat đang xử lý (active) + có tin nhắn mới
4. Chat đang xử lý (active) + không có tin nhắn mới
5. Chat đã đóng (closed)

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
```

---

## 💾 CƠ SỞ DỮ LIỆU

### Chat Schema (MongoDB)

```javascript
{
  sessionId: String,        // ID unique của session
  userName: String,         // Tên user
  userId: String,           // ID user (nếu đăng nhập)
  status: String,           // 'waiting', 'active', 'closed'
  assignedAdmin: String,    // ID admin đang xử lý
  assignedAdminName: String,// Tên admin
  messages: [               // Mảng tin nhắn
    {
      sender: String,       // 'user', 'admin', 'system'
      senderName: String,   // Tên người gửi
      content: String,      // Nội dung
      type: String,         // 'text', 'image', 'product_card', 'voucher', 'order_info'
      timestamp: Date,      // Thời gian
      isBot: Boolean,       // Có phải bot không?
      
      // Dữ liệu bổ sung (tùy type)
      product: Object,      // Thông tin sản phẩm
      voucher: Object,      // Thông tin voucher
      orderId: String,      // ID đơn hàng
      imageUrl: String      // URL hình ảnh
    }
  ],
  unreadByAdmin: Number,    // Số tin nhắn chưa đọc (admin)
  unreadByUser: Number,     // Số tin nhắn chưa đọc (user)
  lastMessage: Date,        // Thời gian tin nhắn cuối
  lastMessagePreview: String,// Preview tin nhắn cuối
  rating: Number,           // Đánh giá (1-5 sao)
  createdAt: Date,          // Thời gian tạo
  updatedAt: Date           // Thời gian cập nhật
}
```

---

## 🚀 TÍNH NĂNG NÂNG CAO

### 1. Gửi Thông Tin Đơn Hàng

**User Side**:
```javascript
// Bước 1: Load danh sách đơn hàng của user
useEffect(() => {
  if (token && isStarted) {
    axios.post(`${url}/api/order/userorders`, {}, { headers: { token } })
      .then(res => setUserOrders(res.data.data || []));
  }
}, [token, isStarted]);

// Bước 2: User click nút 📦
setShowOrderPicker(true);

// Bước 3: User chọn đơn hàng
function sendOrderInfo(order) {
  const orderInfo = `
📦 Đơn hàng: ${order.orderCode}
📅 Ngày: ${new Date(order.date).toLocaleDateString('vi-VN')}
💰 Tổng: ${order.amount}.000 VND
📍 Trạng thái: ${order.status}
🍽️ Món: ${order.items.map(i => i.name).join(', ')}
  `;
  
  sendMessage(orderInfo, 'order_info', { 
    orderId: order._id, 
    orderCode: order.orderCode 
  });
}
```

**Admin Side**:
- Nhận tin nhắn với type = 'order_info'
- Hiển thị dạng card đẹp với thông tin đầy đủ
- Admin có thể tra cứu đơn hàng ngay

### 2. Gửi Sản Phẩm (Admin)

```javascript
// Admin chọn sản phẩm từ danh sách
function sendProduct(product) {
  const message = {
    sender: 'admin',
    senderName: adminName,
    content: `Sản phẩm: ${product.name}`,
    type: 'product_card',
    product: {
      _id: product._id,
      name: product.name,
      price: product.price,
      image: product.image
    },
    timestamp: new Date()
  };
  
  socket.emit('send_message', { sessionId, message });
}
```

**User nhận được**:
- Card sản phẩm với hình ảnh
- Tên và giá
- Có thể click để xem chi tiết

### 3. Gửi Voucher (Admin)

```javascript
function sendVoucher(voucher) {
  const message = {
    sender: 'admin',
    senderName: adminName,
    content: `Mã giảm giá: ${voucher.code}`,
    type: 'voucher',
    voucher: {
      code: voucher.code,
      description: voucher.description,
      value: voucher.value,
      type: voucher.type
    },
    timestamp: new Date()
  };
  
  socket.emit('send_message', { sessionId, message });
}
```

**User nhận được**:
- Card voucher với icon 🎁
- Mã và mô tả
- User có thể copy mã để sử dụng

### 4. Quick Replies (Câu Trả Lời Nhanh)

```javascript
const quickReplies = [
  { text: "Tôi muốn hỏi về đơn hàng", icon: "📦" },
  { text: "Sản phẩm này còn hàng không?", icon: "🛒" },
  { text: "Phí giao hàng bao nhiêu?", icon: "🚚" },
  { text: "Tôi muốn đổi/trả hàng", icon: "↩️" },
  { text: "Có mã giảm giá không?", icon: "🎁" }
];

// Hiển thị khi chat mới bắt đầu (messages.length <= 2)
{messages.length <= 2 && (
  <div className="quick-replies">
    {quickReplies.map((reply, index) => (
      <button key={index} onClick={() => sendMessage(reply.text)}>
        {reply.icon} {reply.text}
      </button>
    ))}
  </div>
)}
```

**Lợi ích**:
- User không cần gõ, chỉ cần click
- Giúp user biết có thể hỏi gì
- Tăng tốc độ tương tác

---

## 📊 THỐNG KÊ & QUẢN LÝ

### Admin Dashboard

**Thống kê realtime**:
```javascript
const stats = {
  waiting: chats.filter(c => c.status === 'waiting').length,
  active: chats.filter(c => c.status === 'active').length,
  closed: chats.filter(c => c.status === 'closed').length,
  totalUnread: chats.reduce((sum, c) => sum + c.unreadByAdmin, 0)
};
```

**Hiển thị**:
- 🔴 Đang chờ: X
- 🟢 Đang xử lý: Y
- ⚪ Đã đóng: Z

---

## 🔒 BẢO MẬT & KIỂM SOÁT

### 1. Yêu Cầu Đăng Nhập
```javascript
// ChatBox chỉ hiển thị khi user đã đăng nhập
if (!token) {
  return null; // Không hiển thị icon chat
}
```

### 2. Validate Session
```javascript
// Backend kiểm tra session có tồn tại không
const chat = await chatModel.findOne({ sessionId });
if (!chat) {
  return res.json({ success: false, message: "Session không hợp lệ" });
}
```

### 3. Rate Limiting
- Giới hạn số tin nhắn/phút để tránh spam
- Timeout giữa các tin nhắn

---

## 🎨 UX/UI HIGHLIGHTS

### 1. Optimistic Updates
- Tin nhắn hiển thị ngay khi gửi
- Không cần đợi server response
- Nếu lỗi → hiển thị nút "Gửi lại"

### 2. Scroll Behavior
```javascript
useEffect(() => {
  messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
}, [messages]);
```
- Tự động scroll xuống khi có tin nhắn mới
- Smooth animation

### 3. Connection Status
```javascript
{!isConnected && (
  <div className="connection-status">
    🔄 Đang kết nối lại...
  </div>
)}
```
- Hiển thị khi mất kết nối
- Tự động reconnect

---


## 🐛 XỬ LÝ LỖI

### 1. Socket Disconnect
```javascript
socket.on('disconnect', () => {
  setIsConnected(false);
  // Tự động reconnect sau 3 giây
  setTimeout(() => {
    socket.connect();
  }, 3000);
});
```

### 2. Message Failed
```javascript
try {
  await axios.post(`${url}/api/chat/send`, message);
} catch (error) {
  // Đánh dấu tin nhắn failed
  setMessages(prev => prev.map((m, i) => 
    i === prev.length - 1 ? { ...m, status: 'failed' } : m
  ));
}
```

### 3. Session Expired
```javascript
// Nếu session đã closed, không cho gửi tin nhắn
if (chatData?.status === 'closed') {
  return (
    <div className="chat-ended">
      <p>Cuộc hội thoại đã kết thúc</p>
      <button onClick={startNewChat}>💬 Bắt đầu chat mới</button>
    </div>
  );
}
```

---

## 🎯 KẾT LUẬN

Hệ thống ChatBox được thiết kế với:
- **Realtime**: Socket.IO đảm bảo chat tức thời
- **Scalable**: Có thể mở rộng cho nhiều admin
- **User-friendly**: Giao diện đơn giản, dễ sử dụng
- **Intelligent**: Bot tự động hỗ trợ khi admin offline
- **Feature-rich**: Hỗ trợ nhiều loại nội dung (text, image, product, voucher, order)

**Công nghệ sử dụng**:
- Frontend: React, Socket.IO Client
- Backend: Node.js, Express, Socket.IO Server
- Database: MongoDB
- Realtime: Socket.IO (WebSocket)

---

