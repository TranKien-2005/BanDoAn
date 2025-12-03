import mongoose from "mongoose"

const reviewSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true },
    foodId: { type: String, required: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'order', default: null },
    
    // Rating 1-5
    rating: { type: Number, required: true, min: 1, max: 5 },
    
    // Nội dung review
    comment: { type: String, maxlength: 500 },
    
    // Tags
    tags: [{
        type: String,
        enum: ["Ngon", "Nóng hổi", "Đúng món", "Giao nhanh", "Đóng gói đẹp", "Phần lớn", "Giá hợp lý", "Lạnh", "Sai món", "Giao chậm"]
    }],
    
    // Ảnh review (optional)
    images: [{ type: String }],
    
    // Trạng thái
    isVerified: { type: Boolean, default: true }, // Từ đơn đã giao
    isApproved: { type: Boolean, default: true }, // Đã duyệt
    isReported: { type: Boolean, default: false }, // Bị report
    reportReason: { type: String },
    
    // Timestamps
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
})

// Index để tìm kiếm nhanh
reviewSchema.index({ foodId: 1, createdAt: -1 });
reviewSchema.index({ userId: 1 });

const reviewModel = mongoose.models.review || mongoose.model("review", reviewSchema);
export default reviewModel;
