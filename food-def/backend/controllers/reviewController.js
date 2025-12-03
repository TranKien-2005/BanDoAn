import reviewModel from "../models/reviewModel.js";
import orderModel from "../models/orderModel.js";
import foodModel from "../models/foodModel.js";

// Danh sách từ cấm (có thể mở rộng)
const badWords = ["đm", "vcl", "vl", "cc", "clm", "dm", "đéo", "địt", "lồn", "cặc"];

// Kiểm tra nội dung spam/chửi
const moderateContent = (text) => {
    if (!text) return { isValid: true };
    const lowerText = text.toLowerCase();
    
    for (const word of badWords) {
        if (lowerText.includes(word)) {
            return { isValid: false, reason: "Nội dung chứa từ ngữ không phù hợp" };
        }
    }
    return { isValid: true };
};

// Tạo review mới
const createReview = async (req, res) => {
    try {
        const { foodId, orderId, rating, comment, tags, images } = req.body;
        
        let isVerified = false;
        
        // Nếu có orderId và không phải "general", kiểm tra đơn hàng
        if (orderId && orderId !== "general") {
            const order = await orderModel.findOne({
                _id: orderId,
                userId: req.body.userId,
                status: "Đã giao hàng"
            });
            
            if (order) {
                isVerified = true; // Đánh giá từ đơn đã mua
            }
        }
        
        // Kiểm tra đã review món này chưa (chỉ cho phép 1 review/user/food)
        const existingReview = await reviewModel.findOne({
            userId: req.body.userId,
            foodId: foodId
        });
        
        if (existingReview) {
            return res.json({ success: false, message: "Bạn đã đánh giá món này rồi" });
        }
        
        // Kiểm duyệt nội dung
        const moderation = moderateContent(comment);
        if (!moderation.isValid) {
            return res.json({ success: false, message: moderation.reason });
        }
        
        const review = new reviewModel({
            userId: req.body.userId,
            foodId,
            orderId: orderId !== "general" ? orderId : null,
            rating,
            comment,
            tags: tags || [],
            images: images || [],
            isVerified
        });
        
        await review.save();
        res.json({ success: true, message: "Đánh giá thành công", data: review });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi tạo đánh giá" });
    }
};

// Lấy reviews của món ăn
const getFoodReviews = async (req, res) => {
    try {
        const { foodId } = req.body;
        
        const reviews = await reviewModel.find({
            foodId,
            isApproved: true
        })
        .populate('userId', 'name avatar')
        .sort({ createdAt: -1 });
        
        // Tính rating trung bình
        const avgRating = reviews.length > 0
            ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
            : 0;
        
        res.json({
            success: true,
            data: {
                reviews,
                avgRating: Math.round(avgRating * 10) / 10,
                totalReviews: reviews.length
            }
        });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi lấy đánh giá" });
    }
};

// Lấy reviews của user
const getUserReviews = async (req, res) => {
    try {
        const reviews = await reviewModel.find({ userId: req.body.userId })
            .populate('foodId', 'name image')
            .sort({ createdAt: -1 });
        
        res.json({ success: true, data: reviews });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi lấy đánh giá" });
    }
};

// Report review
const reportReview = async (req, res) => {
    try {
        const { reviewId, reason } = req.body;
        
        const review = await reviewModel.findByIdAndUpdate(
            reviewId,
            { isReported: true, reportReason: reason },
            { new: true }
        );
        
        if (!review) {
            return res.json({ success: false, message: "Không tìm thấy đánh giá" });
        }
        
        res.json({ success: true, message: "Đã báo cáo đánh giá" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi báo cáo" });
    }
};

// Admin: Lấy tất cả reviews
const getAllReviews = async (req, res) => {
    try {
        const reviews = await reviewModel.find({})
            .populate('userId', 'name email')
            .populate('foodId', 'name')
            .sort({ createdAt: -1 });
        
        res.json({ success: true, data: reviews });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi lấy danh sách đánh giá" });
    }
};

// Admin: Duyệt/Ẩn review
const moderateReview = async (req, res) => {
    try {
        const { reviewId, isApproved } = req.body;
        
        const review = await reviewModel.findByIdAndUpdate(
            reviewId,
            { isApproved },
            { new: true }
        );
        
        if (!review) {
            return res.json({ success: false, message: "Không tìm thấy đánh giá" });
        }
        
        res.json({ success: true, message: isApproved ? "Đã duyệt" : "Đã ẩn", data: review });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi" });
    }
};

export { createReview, getFoodReviews, getUserReviews, reportReview, getAllReviews, moderateReview };
