/**
 * USER MODEL - Schema người dùng
 * Lưu trữ: thông tin cá nhân, địa chỉ, sở thích, giỏ hàng, phân quyền
 */

import mongoose from "mongoose";

/**
 * Schema địa chỉ giao hàng
 * Mỗi user có thể lưu nhiều địa chỉ
 */
const addressSchema = new mongoose.Schema({
    label: { type: String, default: "Nhà" },        // Nhãn: Nhà, Công ty, etc.
    fullName: { type: String, required: true },     // Tên người nhận
    phone: { type: String, required: true },        // SĐT người nhận
    street: { type: String, required: true },       // Địa chỉ chi tiết
    city: { type: String, required: true },         // Thành phố
    state: { type: String },                        // Tỉnh/Bang
    zipcode: { type: String },                      // Mã bưu điện
    country: { type: String, default: "Việt Nam" }, // Quốc gia
    isDefault: { type: Boolean, default: false }    // Địa chỉ mặc định
}, { _id: true });

/**
 * Schema sở thích ăn uống
 * Lưu thông tin về khẩu vị và dị ứng
 */
const preferencesSchema = new mongoose.Schema({
    isVegetarian: { type: Boolean, default: false },                                    // Ăn chay
    noOnion: { type: Boolean, default: false },                                        // Không hành
    noGarlic: { type: Boolean, default: false },                                       // Không tỏi
    spicyLevel: { type: String, enum: ["none", "mild", "medium", "hot"], default: "medium" }, // Độ cay
    allergies: [{ type: String }]                                                       // Danh sách dị ứng
}, { _id: false });

/**
 * Schema chính của User
 */
const userSchema = new mongoose.Schema({
    // === THÔNG TIN CƠ BẢN ===
    name: { type: String, required: true },         // Họ tên
    email: { type: String, required: true, unique: true }, // Email (duy nhất)
    password: { type: String, required: false },    // Mật khẩu (có thể null nếu đăng nhập Google)
    googleId: { type: String, default: null },      // ID Google (nếu đăng nhập bằng Google)
    avatar: { type: String, default: null },        // Ảnh đại diện
    
    // === PHÂN QUYỀN ===
    role: { 
        type: String, 
        enum: ["user", "staff", "admin"], 
        default: "user" 
    },                                              // Vai trò: user/staff/admin
    isActive: { type: Boolean, default: true },    // Trạng thái tài khoản (có bị khóa không)
    
    // === THÔNG TIN LIÊN HỆ ===
    phone: { type: String, default: null },        // Số điện thoại
    phoneVerified: { type: Boolean, default: false }, // Đã xác thực SĐT chưa
    emailVerified: { type: Boolean, default: false }, // Đã xác thực email chưa
    
    // === ĐỊA CHỈ ===
    addresses: [addressSchema],                     // Danh sách địa chỉ đã lưu
    
    // === SỞ THÍCH ===
    preferences: { type: preferencesSchema, default: {} }, // Sở thích ăn uống
    
    // === MÓN YÊU THÍCH ===
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'food' }], // Danh sách món yêu thích
    
    // === ĐIỂM THƯỞNG ===
    loyaltyPoints: { type: Number, default: 0 },   // Điểm tích lũy
    
    // === GIỎ HÀNG ===
    cartData: { type: Object, default: {} },       // Giỏ hàng: { foodId: quantity }
    
    // === THỜI GIAN ===
    createdAt: { type: Date, default: Date.now },  // Ngày tạo tài khoản
    updatedAt: { type: Date, default: Date.now }   // Ngày cập nhật cuối
}, { minimize: false }); // minimize: false để lưu object rỗng

// Tạo model (tránh tạo lại nếu đã có)
const userModel = mongoose.models.user || mongoose.model("user", userSchema);

export default userModel;