/**
 * CHAT BOX - Widget chat hỗ trợ khách hàng
 * Hiển thị: cửa sổ chat, tin nhắn real-time, bot tự động
 * Chức năng: gửi tin nhắn, nhận phản hồi từ admin
 */

import { useState, useEffect, useRef, useContext } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import { StoreContext } from '../../context/StoreContext';
import './ChatBox.css';

const ChatBox = () => {
    const { url, token, food_list } = useContext(StoreContext);
    const [socket, setSocket] = useState(null);
    const [isOpen, setIsOpen] = useState(false);
    const [isConnected, setIsConnected] = useState(false);
    const [adminOnline, setAdminOnline] = useState(false);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [sessionId, setSessionId] = useState(null);
    const [chatData, setChatData] = useState(null);
    const [userName, setUserName] = useState('');
    const [isStarted, setIsStarted] = useState(false);
    const [isTyping, setIsTyping] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showOrderPicker, setShowOrderPicker] = useState(false);
    const [userOrders, setUserOrders] = useState([]);
    const [showRating, setShowRating] = useState(false);
    const [rating, setRating] = useState(0);
    const messagesEndRef = useRef(null);

    // Quick replies
    const quickReplies = [
        { text: "Tôi muốn hỏi về đơn hàng", icon: "📦" },
        { text: "Sản phẩm này còn hàng không?", icon: "🛒" },
        { text: "Phí giao hàng bao nhiêu?", icon: "🚚" },
        { text: "Tôi muốn đổi/trả hàng", icon: "↩️" },
        { text: "Có mã giảm giá không?", icon: "🎁" }
    ];

    // Auto replies (Bot)
    const autoReplies = {
        'đơn hàng': 'Bạn vui lòng cung cấp mã đơn hàng để shop kiểm tra giúp bạn nhé! Hoặc bấm nút "Gửi đơn hàng" bên dưới.',
        'giao hàng': 'Phí giao hàng: 15.000đ - 30.000đ tùy khu vực. Giao hàng trong 30-60 phút.',
        'đổi trả': 'Chính sách đổi trả: Trong vòng 24h nếu món ăn không đúng hoặc bị hư hỏng.',
        'giảm giá': 'Hiện shop đang có chương trình giảm 10% cho đơn từ 100k. Mã: FOOD10',
        'còn hàng': 'Bạn muốn hỏi về sản phẩm nào ạ? Shop sẽ kiểm tra ngay!',
        'thanh toán': 'Shop hỗ trợ thanh toán: COD, Chuyển khoản, Thẻ tín dụng.',
        'giờ': 'Shop hoạt động từ 8:00 - 22:00 hàng ngày.'
    };

    // Khởi tạo socket
    useEffect(() => {
        const newSocket = io(url);
        setSocket(newSocket);

        newSocket.on('connect', () => {
            setIsConnected(true);
        });

        newSocket.on('disconnect', () => {
            setIsConnected(false);
        });

        newSocket.on('admin_status', (data) => {
            setAdminOnline(data.online);
        });

        axios.get(`${url}/api/chat/admin-status`).then(res => {
            if (res.data.success) {
                setAdminOnline(res.data.online);
            }
        });

        const savedSession = localStorage.getItem('chatSessionId');
        if (savedSession) {
            loadExistingChat(savedSession);
        }

        return () => newSocket.close();
    }, [url]);

    // Lắng nghe tin nhắn mới
    useEffect(() => {
        if (!socket || !sessionId) return;

        socket.emit('join_chat', sessionId);

        socket.on('new_message', (data) => {
            if (data.sessionId === sessionId) {
                setMessages(prev => [...prev, data.message]);
                if (!isOpen && data.message.sender === 'admin') {
                    setUnreadCount(prev => prev + 1);
                }
            }
        });

        socket.on('user_typing', (data) => {
            if (data.sessionId === sessionId && data.sender === 'admin') {
                setIsTyping(true);
                setTimeout(() => setIsTyping(false), 2000);
            }
        });

        socket.on('chat_closed', () => {
            setChatData(prev => prev ? { ...prev, status: 'closed' } : null);
            setShowRating(true);
        });

        return () => {
            socket.off('new_message');
            socket.off('user_typing');
            socket.off('chat_closed');
        };
    }, [socket, sessionId, isOpen]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        if (isOpen && sessionId) {
            setUnreadCount(0);
            axios.put(`${url}/api/chat/user-read/${sessionId}`);
        }
    }, [isOpen, sessionId, url]);

    // Load đơn hàng của user
    useEffect(() => {
        if (token && isStarted) {
            axios.post(`${url}/api/order/userorders`, {}, { headers: { token } })
                .then(res => {
                    if (res.data.success) {
                        setUserOrders(res.data.data || []);
                    }
                });
        }
    }, [token, isStarted, url]);

    const loadExistingChat = async (sid) => {
        try {
            const response = await axios.get(`${url}/api/chat/messages/${sid}`);
            if (response.data.success && response.data.data) {
                const chat = response.data.data;
                
                // Nếu chat đã đóng, không load lại mà cho phép tạo mới
                if (chat.status === 'closed') {
                    localStorage.removeItem('chatSessionId');
                    return;
                }
                
                setSessionId(chat.sessionId);
                setChatData(chat);
                setMessages(chat.messages);
                setUserName(chat.userName);
                setIsStarted(true);
            }
        } catch (error) {
            localStorage.removeItem('chatSessionId');
        }
    };

    const startChat = async () => {
        if (!userName.trim()) return;

        try {
            const response = await axios.post(`${url}/api/chat/create`, {
                userName: userName.trim()
            });

            if (response.data.success) {
                const chat = response.data.data;
                setSessionId(chat.sessionId);
                setChatData(chat);
                setMessages(chat.messages);
                setIsStarted(true);
                localStorage.setItem('chatSessionId', chat.sessionId);
            }
        } catch (error) {
            console.log(error);
        }
    };

    const sendMessage = async (content = newMessage, type = 'text', extra = {}) => {
        if (!content.trim() || !sessionId) return;

        const message = {
            sender: 'user',
            senderName: userName,
            content: content.trim(),
            type,
            timestamp: new Date(),
            ...extra
        };

        setMessages(prev => [...prev, message]);
        setNewMessage('');

        if (socket && isConnected) {
            socket.emit('send_message', { sessionId, message });
        } else {
            try {
                await axios.post(`${url}/api/chat/send`, { sessionId, ...message });
            } catch (error) {
                setMessages(prev => prev.map((m, i) => 
                    i === prev.length - 1 ? { ...m, status: 'failed' } : m
                ));
            }
        }

        // Auto reply nếu admin offline
        if (!adminOnline) {
            setTimeout(() => {
                const lowerContent = content.toLowerCase();
                let autoReply = null;
                
                for (const [keyword, reply] of Object.entries(autoReplies)) {
                    if (lowerContent.includes(keyword)) {
                        autoReply = reply;
                        break;
                    }
                }

                if (autoReply) {
                    const botMessage = {
                        sender: 'admin',
                        senderName: 'Bot',
                        content: autoReply,
                        type: 'text',
                        timestamp: new Date(),
                        isBot: true
                    };
                    setMessages(prev => [...prev, botMessage]);
                }
            }, 1000);
        }
    };

    // Gửi thông tin đơn hàng
    const sendOrderInfo = (order) => {
        const orderInfo = `📦 Đơn hàng: ${order.orderCode || '#' + order._id?.slice(-6)}
📅 Ngày: ${new Date(order.date).toLocaleDateString('vi-VN')}
💰 Tổng: ${order.amount}.000 VND
📍 Trạng thái: ${order.status}
🍽️ Món: ${order.items.map(i => i.name).join(', ')}`;
        
        sendMessage(orderInfo, 'order_info', { orderId: order._id, orderCode: order.orderCode });
        setShowOrderPicker(false);
    };

    // Đánh giá chat
    const submitRating = async () => {
        if (rating > 0 && sessionId) {
            try {
                await axios.post(`${url}/api/chat/rate`, { sessionId, rating });
                setShowRating(false);
                // Reset để bắt đầu chat mới
                startNewChat();
            } catch (error) {
                console.log(error);
            }
        }
    };

    // Bắt đầu cuộc hội thoại mới
    const startNewChat = () => {
        localStorage.removeItem('chatSessionId');
        setSessionId(null);
        setChatData(null);
        setMessages([]);
        setIsStarted(false);
        setShowRating(false);
        setRating(0);
        setUserName('');
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (isStarted) {
                sendMessage();
            } else {
                startChat();
            }
        }
    };

    const formatTime = (timestamp) => {
        return new Date(timestamp).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Render message content based on type
    const renderMessageContent = (msg) => {
        if (msg.type === 'system') {
            return <div className="system-message">{msg.content}</div>;
        }
        
        if (msg.type === 'order_info') {
            return (
                <div className="order-card">
                    <div className="order-card-header">📦 Thông tin đơn hàng</div>
                    <pre>{msg.content}</pre>
                </div>
            );
        }

        if (msg.type === 'product_card' && msg.product) {
            return (
                <div className="product-card">
                    <img src={`${url}/images/${msg.product.image}`} alt={msg.product.name} />
                    <div className="product-info">
                        <p className="product-name">{msg.product.name}</p>
                        <p className="product-price">{msg.product.price}.000 VND</p>
                    </div>
                </div>
            );
        }

        if (msg.type === 'voucher' && msg.voucher) {
            return (
                <div className="voucher-card">
                    <span className="voucher-icon">🎁</span>
                    <div className="voucher-info">
                        <p className="voucher-code">{msg.voucher.code}</p>
                        <p className="voucher-desc">{msg.voucher.description}</p>
                    </div>
                </div>
            );
        }

        if (msg.type === 'image') {
            return <img src={msg.imageUrl} alt="Hình ảnh" className="chat-image" />;
        }

        return msg.content;
    };

    const handleChatIconClick = () => {
        if (!token) {
            alert('Vui lòng đăng nhập để sử dụng chat hỗ trợ!');
            return;
        }
        setIsOpen(!isOpen);
    };

    // Ẩn chatbox khi đăng xuất
    useEffect(() => {
        if (!token && isOpen) {
            setIsOpen(false);
        }
    }, [token]);

    // Không hiển thị chat icon nếu chưa đăng nhập
    if (!token) {
        return null;
    }

    return (
        <>
            {/* Chat Icon */}
            <div 
                className={`chat-icon ${adminOnline ? 'online' : 'offline'}`} 
                onClick={handleChatIconClick}
            >
                💬
                <span className={`status-dot ${adminOnline ? 'online' : ''}`}></span>
                {unreadCount > 0 && <span className="unread-badge">{unreadCount}</span>}
            </div>

            {/* Chat Box */}
            {isOpen && (
                <div className="chatbox">
                    <div className="chatbox-header">
                        <div className="header-info">
                            <div className="header-avatar">🍕</div>
                            <div className="header-text">
                                <span className="header-title">Tomato Support</span>
                                <span className={`header-status ${adminOnline ? 'online' : ''}`}>
                                    {adminOnline ? '🟢 Online' : '🤖 Bot đang hỗ trợ'}
                                </span>
                            </div>
                        </div>
                        <button className="close-btn" onClick={() => setIsOpen(false)}>✕</button>
                    </div>

                    {!isStarted ? (
                        <div className="chatbox-start">
                            <div className="start-icon">👋</div>
                            <h3>Xin chào!</h3>
                            <p>Nhập tên để bắt đầu chat</p>
                            <input
                                type="text"
                                placeholder="Tên của bạn..."
                                value={userName}
                                onChange={(e) => setUserName(e.target.value)}
                                onKeyPress={handleKeyPress}
                            />
                            <button onClick={startChat} disabled={!userName.trim()}>
                                Bắt đầu chat
                            </button>
                            {!adminOnline && (
                                <p className="offline-notice">
                                    🤖 Bot sẽ hỗ trợ bạn ngay. Nhân viên sẽ trả lời sớm nhất!
                                </p>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="chatbox-messages">
                                {messages.map((msg, index) => (
                                    <div 
                                        key={index} 
                                        className={`chat-message ${msg.sender} ${msg.type === 'system' ? 'system' : ''} ${msg.isBot ? 'bot' : ''}`}
                                    >
                                        {msg.type !== 'system' && (
                                            <>
                                                <div className="message-content">
                                                    {renderMessageContent(msg)}
                                                </div>
                                                <div className="message-meta">
                                                    <span className="message-time">{formatTime(msg.timestamp)}</span>
                                                    {msg.isBot && <span className="bot-label">🤖</span>}
                                                    {msg.status === 'failed' && (
                                                        <span className="message-failed" onClick={() => sendMessage(msg.content)}>
                                                            ⚠️ Gửi lại
                                                        </span>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                        {msg.type === 'system' && renderMessageContent(msg)}
                                    </div>
                                ))}
                                
                                {isTyping && (
                                    <div className="typing-indicator">
                                        <span></span><span></span><span></span>
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Quick Replies */}
                            {messages.length <= 2 && (
                                <div className="quick-replies">
                                    {quickReplies.map((reply, index) => (
                                        <button key={index} onClick={() => sendMessage(reply.text)}>
                                            {reply.icon} {reply.text}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Order Picker */}
                            {showOrderPicker && userOrders.length > 0 && (
                                <div className="order-picker">
                                    <div className="order-picker-header">
                                        <span>Chọn đơn hàng để gửi</span>
                                        <button onClick={() => setShowOrderPicker(false)}>✕</button>
                                    </div>
                                    <div className="order-picker-list">
                                        {userOrders.slice(0, 5).map(order => (
                                            <div 
                                                key={order._id} 
                                                className="order-picker-item"
                                                onClick={() => sendOrderInfo(order)}
                                            >
                                                <span className="order-code">{order.orderCode || '#' + order._id?.slice(-6)}</span>
                                                <span className="order-status">{order.status}</span>
                                                <span className="order-amount">{order.amount}.000đ</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Rating Modal */}
                            {showRating && (
                                <div className="rating-modal">
                                    <p>Đánh giá cuộc hội thoại</p>
                                    <div className="rating-stars">
                                        {[1,2,3,4,5].map(star => (
                                            <span 
                                                key={star}
                                                className={star <= rating ? 'active' : ''}
                                                onClick={() => setRating(star)}
                                            >★</span>
                                        ))}
                                    </div>
                                    <div className="rating-actions">
                                        <button onClick={submitRating} disabled={rating === 0}>Gửi đánh giá</button>
                                        <button className="btn-skip" onClick={startNewChat}>Bỏ qua</button>
                                    </div>
                                </div>
                            )}

                            {chatData?.status === 'closed' ? (
                                <div className="chat-ended">
                                    <p>Cuộc hội thoại đã kết thúc</p>
                                    <button onClick={startNewChat}>💬 Bắt đầu chat mới</button>
                                </div>
                            ) : (
                                <div className="chatbox-input">
                                    {token && userOrders.length > 0 && (
                                        <button 
                                            className="btn-order"
                                            onClick={() => setShowOrderPicker(!showOrderPicker)}
                                            title="Gửi thông tin đơn hàng"
                                        >
                                            📦
                                        </button>
                                    )}
                                    <input
                                        type="text"
                                        placeholder="Nhập tin nhắn..."
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        onKeyPress={handleKeyPress}
                                    />
                                    <button 
                                        onClick={() => sendMessage()} 
                                        disabled={!newMessage.trim()}
                                    >
                                        ➤
                                    </button>
                                </div>
                            )}

                            {!isConnected && (
                                <div className="connection-status">🔄 Đang kết nối lại...</div>
                            )}
                        </>
                    )}
                </div>
            )}
        </>
    );
};

export default ChatBox;
