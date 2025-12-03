import chatModel from "../models/chatModel.js";
import { v4 as uuidv4 } from 'uuid';

// Tạo hoặc lấy chat session
const getOrCreateChat = async (req, res) => {
    try {
        const { sessionId, userId, userName, userEmail, userPhone } = req.body;
        
        // Tìm chat theo sessionId hoặc userId
        let chat = null;
        
        if (userId) {
            // Khách đã đăng nhập - tìm chat mở của user
            chat = await chatModel.findOne({ 
                userId, 
                status: { $ne: 'closed' } 
            });
        }
        
        if (!chat && sessionId) {
            // Tìm theo sessionId
            chat = await chatModel.findOne({ sessionId });
        }
        
        if (!chat) {
            // Tạo mới
            const newSessionId = sessionId || uuidv4();
            chat = new chatModel({ 
                sessionId: newSessionId,
                userId,
                userName: userName || 'Khách',
                userEmail,
                userPhone,
                messages: [{
                    sender: 'system',
                    content: 'Xin chào! Bạn cần hỗ trợ gì?',
                    type: 'system',
                    timestamp: new Date()
                }]
            });
            await chat.save();
        }
        
        res.json({ success: true, data: chat });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi tạo chat" });
    }
};

// Gửi tin nhắn (backup API nếu socket fail)
const sendMessage = async (req, res) => {
    try {
        const { sessionId, content, sender, senderName, type, imageUrl } = req.body;
        
        const chat = await chatModel.findOne({ sessionId });
        if (!chat) {
            return res.json({ success: false, message: "Chat không tồn tại" });
        }
        
        const message = {
            sender,
            senderName,
            content,
            type: type || 'text',
            imageUrl,
            timestamp: new Date(),
            status: 'sent'
        };
        
        chat.messages.push(message);
        chat.lastMessage = new Date();
        chat.lastMessagePreview = content?.slice(0, 50) || '[Hình ảnh]';
        
        if (sender === 'user') {
            chat.unreadByAdmin += 1;
            if (chat.status === 'closed') {
                chat.status = 'waiting';
            }
        } else if (sender === 'admin') {
            chat.unreadByUser += 1;
            if (chat.status === 'waiting') {
                chat.status = 'active';
            }
        }
        
        await chat.save();
        res.json({ success: true, data: chat, message });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi gửi tin nhắn" });
    }
};

// Lấy tin nhắn của chat
const getMessages = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const chat = await chatModel.findOne({ sessionId });
        
        if (!chat) {
            return res.json({ success: false, message: "Chat không tồn tại" });
        }
        
        res.json({ success: true, data: chat });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi lấy tin nhắn" });
    }
};

// Lấy lịch sử chat của user
const getUserChatHistory = async (req, res) => {
    try {
        const { userId } = req.params;
        const chats = await chatModel.find({ userId }).sort({ lastMessage: -1 });
        res.json({ success: true, data: chats });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi lấy lịch sử chat" });
    }
};

// Admin: Lấy tất cả chat với filter
const getAllChats = async (req, res) => {
    try {
        const { status, tag } = req.query;
        
        let filter = {};
        if (status && status !== 'all') {
            filter.status = status;
        }
        if (tag) {
            filter.tags = tag;
        }
        
        const chats = await chatModel.find(filter).sort({ lastMessage: -1 });
        res.json({ success: true, data: chats });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi lấy danh sách chat" });
    }
};

// Admin: Đánh dấu đã đọc
const markAsRead = async (req, res) => {
    try {
        const { sessionId } = req.params;
        await chatModel.findOneAndUpdate({ sessionId }, { unreadByAdmin: 0 });
        res.json({ success: true });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi cập nhật" });
    }
};

// User: Đánh dấu đã đọc
const markAsReadByUser = async (req, res) => {
    try {
        const { sessionId } = req.params;
        await chatModel.findOneAndUpdate({ sessionId }, { unreadByUser: 0 });
        res.json({ success: true });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi cập nhật" });
    }
};

// Đóng chat
const closeChat = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const chat = await chatModel.findOneAndUpdate(
            { sessionId },
            { status: 'closed' },
            { new: true }
        );
        res.json({ success: true, data: chat });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi đóng chat" });
    }
};

// Gán admin
const assignAdmin = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const { adminId, adminName } = req.body;
        
        const chat = await chatModel.findOneAndUpdate(
            { sessionId },
            { 
                assignedAdmin: adminId,
                assignedAdminName: adminName,
                status: 'active'
            },
            { new: true }
        );
        res.json({ success: true, data: chat });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi gán admin" });
    }
};

// Thêm tag
const addTag = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const { tag } = req.body;
        
        const chat = await chatModel.findOneAndUpdate(
            { sessionId },
            { $addToSet: { tags: tag } },
            { new: true }
        );
        res.json({ success: true, data: chat });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi thêm tag" });
    }
};

// Xóa tag
const removeTag = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const { tag } = req.body;
        
        const chat = await chatModel.findOneAndUpdate(
            { sessionId },
            { $pull: { tags: tag } },
            { new: true }
        );
        res.json({ success: true, data: chat });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi xóa tag" });
    }
};

// Thống kê
const getStats = async (req, res) => {
    try {
        const total = await chatModel.countDocuments();
        const waiting = await chatModel.countDocuments({ status: 'waiting' });
        const active = await chatModel.countDocuments({ status: 'active' });
        const closed = await chatModel.countDocuments({ status: 'closed' });
        
        // Thống kê theo tag
        const tagStats = await chatModel.aggregate([
            { $unwind: '$tags' },
            { $group: { _id: '$tags', count: { $sum: 1 } } }
        ]);
        
        res.json({ 
            success: true, 
            data: { total, waiting, active, closed, tagStats } 
        });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi lấy thống kê" });
    }
};

// Cập nhật ghi chú nội bộ
const updateNotes = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const { notes } = req.body;
        
        const chat = await chatModel.findOneAndUpdate(
            { sessionId },
            { internalNotes: notes },
            { new: true }
        );
        res.json({ success: true, data: chat });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi cập nhật ghi chú" });
    }
};

// Đánh giá chat
const rateChat = async (req, res) => {
    try {
        const { sessionId, rating } = req.body;
        
        const chat = await chatModel.findOneAndUpdate(
            { sessionId },
            { rating },
            { new: true }
        );
        res.json({ success: true, data: chat });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi đánh giá" });
    }
};

export { 
    getOrCreateChat, 
    sendMessage, 
    getMessages, 
    getUserChatHistory,
    getAllChats, 
    markAsRead,
    markAsReadByUser,
    closeChat,
    assignAdmin,
    addTag,
    removeTag,
    getStats,
    updateNotes,
    rateChat
};
