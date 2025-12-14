/**
 * CHAT SUPPORT ADMIN - Trang hỗ trợ khách hàng
 * Hiển thị: danh sách chat, tin nhắn real-time, thông tin khách
 * Chức năng: trả lời chat, gửi voucher, tra cứu đơn hàng, gắn tag
 */

import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import { toast } from 'react-toastify';
import './ChatSupport.css';

const ChatSupport = ({ url }) => {
    const [socket, setSocket] = useState(null);
    const [chats, setChats] = useState([]);
    const [selectedChat, setSelectedChat] = useState(null);
    const [newMessage, setNewMessage] = useState('');
    const [filter, setFilter] = useState('all');
    const [stats, setStats] = useState(null);
    const [isTyping, setIsTyping] = useState(false);
    const [searchOrder, setSearchOrder] = useState('');
    const [orderResult, setOrderResult] = useState(null);
    const [foods, setFoods] = useState([]);
    const [showProductPicker, setShowProductPicker] = useState(false);
    const messagesEndRef = useRef(null);
    
    const adminId = 'admin_' + Date.now();
    const adminName = 'Admin';

    // Tags
    const availableTags = [
        { name: 'Tư vấn', color: '#2196f3' },
        { name: 'Đơn hàng', color: '#ff9800' },
        { name: 'Khiếu nại', color: '#f44336' },
        { name: 'Đổi/Trả', color: '#9c27b0' },
        { name: 'Khách VIP', color: '#ffc107' },
        { name: 'Đã chốt đơn', color: '#4caf50' }
    ];

    // Quick replies templates
    const quickReplies = [
        { text: "Dạ shop chào bạn! Shop có thể hỗ trợ gì cho bạn ạ? 😊", icon: "👋" },
        { text: "Dạ vâng, em kiểm tra ngay ạ!", icon: "✅" },
        { text: "Anh/chị vui lòng cho em xin mã đơn hàng ạ", icon: "📦" },
        { text: "Sản phẩm này hiện còn hàng ạ", icon: "✔️" },
        { text: "Phí giao hàng là 15.000đ - 30.000đ tùy khu vực ạ", icon: "🚚" },
        { text: "Shop xin lỗi vì sự bất tiện này ạ. Shop sẽ hỗ trợ ngay!", icon: "🙏" },
        { text: "Em cảm ơn anh/chị đã ủng hộ shop ạ! 💕", icon: "❤️" }
    ];

    // Vouchers
    const vouchers = [
        { code: 'FOOD10', description: 'Giảm 10% đơn từ 100k', discount: '10%' },
        { code: 'FREESHIP', description: 'Miễn phí giao hàng', discount: 'Free ship' },
        { code: 'NEW20', description: 'Giảm 20k cho khách mới', discount: '20k' }
    ];

    // Socket setup
    useEffect(() => {
        const newSocket = io(url);
        setSocket(newSocket);

        newSocket.on('connect', () => {
            newSocket.emit('admin_join', adminId);
        });

        newSocket.on('chat_updated', (chat) => {
            setChats(prev => {
                const index = prev.findIndex(c => c.sessionId === chat.sessionId);
                if (index >= 0) {
                    const updated = [...prev];
                    updated[index] = chat;
                    return updated.sort((a, b) => new Date(b.lastMessage) - new Date(a.lastMessage));
                }
                return [chat, ...prev];
            });
            
            if (selectedChat?.sessionId === chat.sessionId) {
                setSelectedChat(chat);
            }
        });

        newSocket.on('new_message', (data) => {
            if (selectedChat?.sessionId === data.sessionId) {
                setSelectedChat(prev => ({
                    ...prev,
                    messages: [...prev.messages, data.message]
                }));
            }
            // Notification sound
            if (data.message.sender === 'user') {
                new Audio('/notification.mp3').play().catch(() => {});
            }
        });

        newSocket.on('user_typing', (data) => {
            if (selectedChat?.sessionId === data.sessionId) {
                setIsTyping(true);
                setTimeout(() => setIsTyping(false), 2000);
            }
        });

        return () => newSocket.close();
    }, [url, selectedChat?.sessionId]);

    useEffect(() => {
        fetchChats();
        fetchStats();
        fetchFoods();
    }, [filter]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [selectedChat?.messages]);

    const fetchChats = async () => {
        try {
            const response = await axios.get(`${url}/api/chat/all`, {
                params: { status: filter !== 'all' ? filter : undefined }
            });
            if (response.data.success) {
                setChats(response.data.data);
            }
        } catch (error) {
            console.log(error);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await axios.get(`${url}/api/chat/stats`);
            if (response.data.success) {
                setStats(response.data.data);
            }
        } catch (error) {
            console.log(error);
        }
    };

    const fetchFoods = async () => {
        try {
            const response = await axios.get(`${url}/api/food/list`);
            if (response.data.success) {
                setFoods(response.data.data);
            }
        } catch (error) {
            console.log(error);
        }
    };

    const selectChat = async (chat) => {
        setSelectedChat(chat);
        setOrderResult(null);
        
        if (socket) {
            socket.emit('join_chat', chat.sessionId);
            socket.emit('mark_read', chat.sessionId);
        }
        
        if (!chat.assignedAdmin && chat.status === 'waiting') {
            socket.emit('assign_chat', {
                sessionId: chat.sessionId,
                adminId,
                adminName
            });
        }
    };

    const sendMessage = async (content = newMessage, type = 'text', extra = {}) => {
        if (!content.trim() || !selectedChat) return;

        const message = {
            sender: 'admin',
            senderName: adminName,
            content: content.trim(),
            type,
            timestamp: new Date(),
            ...extra
        };

        if (socket) {
            socket.emit('send_message', { 
                sessionId: selectedChat.sessionId, 
                message 
            });
        }
        
        setNewMessage('');
        setShowProductPicker(false);
    };

    // Gửi product card
    const sendProductCard = (product) => {
        const message = {
            sender: 'admin',
            senderName: adminName,
            content: `${product.name} - ${product.price}.000đ`,
            type: 'product_card',
            product: {
                _id: product._id,
                name: product.name,
                price: product.price,
                image: product.image,
                foodCode: product.foodCode
            },
            timestamp: new Date()
        };

        if (socket) {
            socket.emit('send_message', { 
                sessionId: selectedChat.sessionId, 
                message 
            });
        }
        setShowProductPicker(false);
    };

    // Gửi voucher
    const sendVoucher = (voucher) => {
        const message = {
            sender: 'admin',
            senderName: adminName,
            content: `🎁 Mã giảm giá: ${voucher.code}`,
            type: 'voucher',
            voucher,
            timestamp: new Date()
        };

        if (socket) {
            socket.emit('send_message', { 
                sessionId: selectedChat.sessionId, 
                message 
            });
        }
    };

    // Tìm đơn hàng
    const searchOrderByCode = async () => {
        if (!searchOrder.trim()) return;
        try {
            const response = await axios.get(`${url}/api/order/find/${searchOrder.trim()}`);
            if (response.data.success) {
                setOrderResult(response.data.data);
            } else {
                toast.error('Không tìm thấy đơn hàng');
            }
        } catch (error) {
            toast.error('Lỗi tìm kiếm');
        }
    };

    const closeChat = () => {
        if (!selectedChat) return;
        if (socket) {
            socket.emit('close_chat', selectedChat.sessionId);
        }
        toast.success('Đã đóng chat');
    };

    const addTag = async (tag) => {
        if (!selectedChat) return;
        try {
            const response = await axios.put(`${url}/api/chat/tag/${selectedChat.sessionId}`, { tag });
            if (response.data.success) {
                setSelectedChat(response.data.data);
                fetchChats();
            }
        } catch (error) {
            toast.error('Lỗi thêm tag');
        }
    };

    const removeTag = async (tag) => {
        if (!selectedChat) return;
        try {
            const response = await axios.delete(`${url}/api/chat/tag/${selectedChat.sessionId}`, { 
                data: { tag } 
            });
            if (response.data.success) {
                setSelectedChat(response.data.data);
                fetchChats();
            }
        } catch (error) {
            toast.error('Lỗi xóa tag');
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        
        if (diff < 60000) return 'Vừa xong';
        if (diff < 3600000) return `${Math.floor(diff/60000)}p trước`;
        if (diff < 86400000) return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        return date.toLocaleDateString('vi-VN');
    };

    const getStatusColor = (status) => {
        switch(status) {
            case 'waiting': return '#ff9800';
            case 'active': return '#4caf50';
            case 'closed': return '#9e9e9e';
            default: return '#9e9e9e';
        }
    };

    // Render message
    const renderMessage = (msg) => {
        if (msg.type === 'system') {
            return <div className="system-msg">{msg.content}</div>;
        }

        if (msg.type === 'order_info') {
            return (
                <div className="order-info-card">
                    <div className="card-header">📦 Thông tin đơn hàng</div>
                    <pre>{msg.content}</pre>
                </div>
            );
        }

        if (msg.type === 'product_card' && msg.product) {
            return (
                <div className="product-card-msg">
                    <img src={`${url}/images/${msg.product.image}`} alt="" />
                    <div>
                        <p className="name">{msg.product.name}</p>
                        <p className="code">{msg.product.foodCode}</p>
                        <p className="price">{msg.product.price}.000đ</p>
                    </div>
                </div>
            );
        }

        if (msg.type === 'voucher' && msg.voucher) {
            return (
                <div className="voucher-msg">
                    <span className="icon">🎁</span>
                    <div>
                        <p className="code">{msg.voucher.code}</p>
                        <p className="desc">{msg.voucher.description}</p>
                    </div>
                </div>
            );
        }

        return msg.content;
    };

    const totalUnread = chats.reduce((sum, c) => sum + c.unreadByAdmin, 0);

    return (
        <div className='chat-support-page'>
            <div className="chat-header">
                <h2>💬 Hỗ Trợ Khách Hàng {totalUnread > 0 && <span className="badge">{totalUnread}</span>}</h2>
                {stats && (
                    <div className="chat-stats">
                        <span className="stat waiting">🟠 {stats.waiting}</span>
                        <span className="stat active">🟢 {stats.active}</span>
                        <span className="stat closed">⚪ {stats.closed}</span>
                    </div>
                )}
            </div>

            <div className="chat-container">
                {/* Sidebar */}
                <div className="chat-sidebar">
                    <div className="chat-filter">
                        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                            <option value="all">Tất cả ({chats.length})</option>
                            <option value="waiting">Chờ trả lời</option>
                            <option value="active">Đang xử lý</option>
                            <option value="closed">Đã đóng</option>
                        </select>
                    </div>

                    <div className="chat-list">
                        {chats.length === 0 ? (
                            <div className="no-chats">Chưa có chat</div>
                        ) : (
                            chats.map(chat => (
                                <div 
                                    key={chat.sessionId}
                                    className={`chat-item ${selectedChat?.sessionId === chat.sessionId ? 'active' : ''}`}
                                    onClick={() => selectChat(chat)}
                                >
                                    <div className="avatar">{chat.userName.charAt(0).toUpperCase()}</div>
                                    <div className="info">
                                        <div className="header">
                                            <span className="name">{chat.userName}</span>
                                            <span className="time">{formatTime(chat.lastMessage)}</span>
                                        </div>
                                        <div className="preview">{chat.lastMessagePreview || 'Chưa có tin'}</div>
                                        <div className="meta">
                                            <span className="status" style={{ background: getStatusColor(chat.status) }}>
                                                {chat.status === 'waiting' ? 'Chờ' : chat.status === 'active' ? 'Đang xử lý' : 'Đóng'}
                                            </span>
                                            {chat.tags?.map(tag => (
                                                <span key={tag} className="tag-mini">{tag}</span>
                                            ))}
                                            {chat.unreadByAdmin > 0 && <span className="unread">{chat.unreadByAdmin}</span>}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Main Chat */}
                <div className="chat-main">
                    {selectedChat ? (
                        <>
                            <div className="chat-main-header">
                                <div className="customer">
                                    <div className="avatar">{selectedChat.userName.charAt(0).toUpperCase()}</div>
                                    <div>
                                        <h4>{selectedChat.userName}</h4>
                                        <span>{selectedChat.userEmail || 'Khách vãng lai'}</span>
                                    </div>
                                </div>
                                <div className="actions">
                                    {selectedChat.status !== 'closed' && (
                                        <button className="btn-close" onClick={closeChat}>Đóng chat</button>
                                    )}
                                </div>
                            </div>

                            {/* Tags */}
                            <div className="chat-tags">
                                {selectedChat.tags?.map(tag => {
                                    const tagInfo = availableTags.find(t => t.name === tag);
                                    return (
                                        <span key={tag} className="tag" style={{ background: tagInfo?.color || '#999' }}>
                                            {tag}
                                            <button onClick={() => removeTag(tag)}>×</button>
                                        </span>
                                    );
                                })}
                                <select onChange={(e) => { if (e.target.value) { addTag(e.target.value); e.target.value = ''; } }}>
                                    <option value="">+ Tag</option>
                                    {availableTags.filter(t => !selectedChat.tags?.includes(t.name)).map(tag => (
                                        <option key={tag.name} value={tag.name}>{tag.name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Messages */}
                            <div className="chat-messages">
                                {selectedChat.messages.map((msg, index) => (
                                    <div key={index} className={`message ${msg.sender} ${msg.type === 'system' ? 'system' : ''}`}>
                                        {msg.type !== 'system' && (
                                            <>
                                                <div className="sender">
                                                    {msg.sender === 'admin' ? '👨‍💼' : '👤'} {msg.senderName || (msg.sender === 'admin' ? 'Admin' : selectedChat.userName)}
                                                    {msg.isBot && ' 🤖'}
                                                </div>
                                                <div className="content">{renderMessage(msg)}</div>
                                                <div className="time">{new Date(msg.timestamp).toLocaleTimeString('vi-VN')}</div>
                                            </>
                                        )}
                                        {msg.type === 'system' && renderMessage(msg)}
                                    </div>
                                ))}
                                {isTyping && <div className="typing">Khách đang nhập...</div>}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Quick Actions */}
                            {selectedChat.status !== 'closed' && (
                                <>
                                    <div className="quick-actions">
                                        <div className="quick-replies">
                                            {quickReplies.slice(0, 4).map((reply, i) => (
                                                <button key={i} onClick={() => sendMessage(reply.text)}>
                                                    {reply.icon}
                                                </button>
                                            ))}
                                            <button onClick={() => setShowProductPicker(!showProductPicker)}>🛒</button>
                                        </div>
                                        <div className="voucher-btns">
                                            {vouchers.map(v => (
                                                <button key={v.code} onClick={() => sendVoucher(v)} title={v.description}>
                                                    🎁 {v.code}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Product Picker */}
                                    {showProductPicker && (
                                        <div className="product-picker">
                                            <div className="picker-header">
                                                <span>Chọn sản phẩm gửi</span>
                                                <button onClick={() => setShowProductPicker(false)}>✕</button>
                                            </div>
                                            <div className="picker-list">
                                                {foods.slice(0, 10).map(food => (
                                                    <div key={food._id} className="picker-item" onClick={() => sendProductCard(food)}>
                                                        <img src={`${url}/images/${food.image}`} alt="" />
                                                        <div>
                                                            <p>{food.name}</p>
                                                            <span>{food.price}.000đ</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="chat-input">
                                        <input
                                            type="text"
                                            placeholder="Nhập tin nhắn..."
                                            value={newMessage}
                                            onChange={(e) => setNewMessage(e.target.value)}
                                            onKeyPress={handleKeyPress}
                                        />
                                        <button onClick={() => sendMessage()} disabled={!newMessage.trim()}>Gửi</button>
                                    </div>
                                </>
                            )}

                            {selectedChat.status === 'closed' && (
                                <div className="chat-closed">Chat đã đóng</div>
                            )}
                        </>
                    ) : (
                        <div className="no-chat">
                            <span>💬</span>
                            <p>Chọn chat để bắt đầu hỗ trợ</p>
                        </div>
                    )}
                </div>

                {/* Info Panel */}
                {selectedChat && (
                    <div className="chat-info">
                        <h3>Thông tin</h3>
                        <div className="info-item">
                            <label>Khách hàng</label>
                            <p>{selectedChat.userName}</p>
                        </div>
                        <div className="info-item">
                            <label>Trạng thái</label>
                            <p style={{ color: getStatusColor(selectedChat.status) }}>
                                {selectedChat.status === 'waiting' ? '🟠 Chờ' : selectedChat.status === 'active' ? '🟢 Đang xử lý' : '⚪ Đóng'}
                            </p>
                        </div>
                        <div className="info-item">
                            <label>Nhân viên</label>
                            <p>{selectedChat.assignedAdminName || 'Chưa gán'}</p>
                        </div>
                        <div className="info-item">
                            <label>Bắt đầu</label>
                            <p>{new Date(selectedChat.createdAt).toLocaleString('vi-VN')}</p>
                        </div>

                        {/* Order Search */}
                        <div className="order-search">
                            <h4>🔍 Tra cứu đơn hàng</h4>
                            <div className="search-box">
                                <input
                                    type="text"
                                    placeholder="Nhập mã đơn..."
                                    value={searchOrder}
                                    onChange={(e) => setSearchOrder(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && searchOrderByCode()}
                                />
                                <button onClick={searchOrderByCode}>Tìm</button>
                            </div>
                            {orderResult && (
                                <div className="order-result">
                                    <p><strong>{orderResult.orderCode}</strong></p>
                                    <p>Khách: {orderResult.address?.firstName} {orderResult.address?.lastName}</p>
                                    <p>SĐT: {orderResult.address?.phone}</p>
                                    <p>Tổng: {orderResult.amount}.000đ</p>
                                    <p>Trạng thái: {orderResult.status}</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChatSupport;
