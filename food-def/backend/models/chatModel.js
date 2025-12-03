import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    sender: { type: String, enum: ['user', 'admin', 'system'], required: true },
    senderName: { type: String },
    content: { type: String },
    type: { type: String, enum: ['text', 'image', 'system', 'quick_reply', 'order_info', 'product_card', 'voucher'], default: 'text' },
    product: { type: Object },
    voucher: { type: Object },
    orderId: { type: String },
    orderCode: { type: String },
    isBot: { type: Boolean, default: false },
    imageUrl: { type: String },
    timestamp: { type: Date, default: Date.now },
    status: { type: String, enum: ['sent', 'delivered', 'read', 'failed'], default: 'sent' }
});

const chatSchema = new mongoose.Schema({
    sessionId: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user' },
    userName: { type: String, required: true },
    userEmail: { type: String },
    userPhone: { type: String },
    userAvatar: { type: String },
    
    // Trạng thái
    status: { 
        type: String, 
        enum: ['waiting', 'active', 'closed'], 
        default: 'waiting' 
    },
    
    // Admin được gán
    assignedAdmin: { type: String },
    assignedAdminName: { type: String },
    
    // Tags phân loại
    tags: [{ type: String }],
    
    // Tin nhắn
    messages: [messageSchema],
    
    // Thống kê
    lastMessage: { type: Date, default: Date.now },
    lastMessagePreview: { type: String },
    unreadByAdmin: { type: Number, default: 0 },
    unreadByUser: { type: Number, default: 0 },
    
    // Thông tin đơn hàng liên quan
    relatedOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'order' },
    
    // Ghi chú nội bộ
    internalNotes: { type: String },
    
    // Đánh giá
    rating: { type: Number, min: 1, max: 5 }
    
}, { timestamps: true });

// Index
chatSchema.index({ sessionId: 1 });
chatSchema.index({ status: 1, lastMessage: -1 });
chatSchema.index({ userId: 1 });

const chatModel = mongoose.models.chat || mongoose.model("chat", chatSchema);

export default chatModel;
