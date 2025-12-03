import mongoose from "mongoose"

// Schema địa chỉ
const addressSchema = new mongoose.Schema({
    label: { type: String, default: "Nhà" }, // Nhà, Công ty, etc.
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String },
    zipcode: { type: String },
    country: { type: String, default: "Việt Nam" },
    isDefault: { type: Boolean, default: false }
}, { _id: true });

// Schema preferences
const preferencesSchema = new mongoose.Schema({
    isVegetarian: { type: Boolean, default: false }, // Ăn chay
    noOnion: { type: Boolean, default: false }, // Không hành
    noGarlic: { type: Boolean, default: false }, // Không tỏi
    spicyLevel: { type: String, enum: ["none", "mild", "medium", "hot"], default: "medium" },
    allergies: [{ type: String }] // Dị ứng
}, { _id: false });

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: false },
    googleId: { type: String, default: null },
    avatar: { type: String, default: null },
    
    // Thông tin liên hệ
    phone: { type: String, default: null },
    phoneVerified: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    
    // Địa chỉ đã lưu
    addresses: [addressSchema],
    
    // Preferences
    preferences: { type: preferencesSchema, default: {} },
    
    // Món yêu thích
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'food' }],
    
    // Điểm thưởng
    loyaltyPoints: { type: Number, default: 0 },
    
    // Giỏ hàng
    cartData: { type: Object, default: {} },
    
    // Timestamps
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
}, { minimize: false })

const userModel = mongoose.models.user || mongoose.model("user", userSchema);
export default userModel;