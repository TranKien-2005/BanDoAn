/**
 * ORDER MODEL - Schema đơn hàng
 * Lưu trữ thông tin đơn hàng, trạng thái, lịch sử
 */

/**
 * ORDER MODEL - Schema đơn hàng
 * Lưu trữ thông tin đơn hàng, trạng thái, lịch sử
 */

import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
    // === THÔNG TIN CƠ BẢN ===
    orderCode: { type: String, unique: true },      // Mã đơn hàng (VD: DH2412140001)
    userId: { type: String, required: true },       // ID người đặt
    items: { type: Array, required: true },         // Danh sách món: [{_id, name, price, quantity, image}]
    amount: { type: Number, required: true },       // Tổng tiền (đã bao gồm phí ship)
    address: { type: Object, required: true },      // Địa chỉ giao hàng
    
    // === TRẠNG THÁI ===
    status: {
        type: String,
        default: "Xác nhận đơn hàng",
        enum: [
            "Xác nhận đơn hàng",  // Mới tạo, chờ xác nhận
            "Đã xác nhận",        // Admin đã xác nhận
            "Chờ lấy đồ ăn",      // Đang chuẩn bị món
            "Đang giao",          // Shipper đang giao
            "Đã giao",            // Đã giao đến khách
            "Hoàn thành",         // Khách đã nhận hàng
            "Đã hủy"              // Đơn bị hủy
        ]
    },
    
    // === LỊCH SỬ TRẠNG THÁI ===
    statusHistory: [{
        status: String,                              // Trạng thái
        timestamp: { type: Date, default: Date.now },// Thời gian
        note: String                                 // Ghi chú
    }],
    
    // === THANH TOÁN ===
    date: { type: Date, default: Date.now() },      // Ngày đặt hàng
    payment: { type: Boolean, default: false },     // Đã thanh toán chưa
    
    // === ĐÁNH GIÁ ===
    isReviewed: { type: Boolean, default: false },  // Đã đánh giá chưa
    
    // === HỦY ĐƠN ===
    isCancelled: { type: Boolean, default: false }, // Đã hủy chưa
    cancelReason: { type: String },                 // Lý do hủy
    cancelledAt: { type: Date },                    // Thời gian hủy
    cancelledBy: { type: String }                   // Người hủy: 'user' hoặc 'admin'
});

/**
 * Middleware: Tự động tạo mã đơn và lịch sử trước khi lưu
 */
orderSchema.pre('save', async function(next) {
    // Tạo mã đơn hàng nếu chưa có
    // Format: DH + ngày (YYMMDD) + số thứ tự (4 chữ số)
    if (!this.orderCode) {
        const date = new Date();
        const dateStr = date.toISOString().slice(2, 10).replace(/-/g, '');
        const count = await mongoose.model('order').countDocuments();
        this.orderCode = `DH${dateStr}${String(count + 1).padStart(4, '0')}`;
    }
    
    // Khởi tạo lịch sử trạng thái cho đơn mới
    if (this.isNew && (!this.statusHistory || this.statusHistory.length === 0)) {
        this.statusHistory = [{
            status: this.status || "Xác nhận đơn hàng",
            timestamp: new Date(),
            note: "Đơn hàng được tạo"
        }];
    }
    
    next();
});

// Tạo model (tránh tạo lại nếu đã có)
const orderModel = mongoose.models.order || mongoose.model("order", orderSchema);

export default orderModel;
