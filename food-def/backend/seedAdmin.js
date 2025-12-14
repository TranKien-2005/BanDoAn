// Script tạo tài khoản admin đầu tiên
// Chạy: node seedAdmin.js

import mongoose from "mongoose";
import bcrypt from "bcrypt";
import 'dotenv/config.js';

// Kết nối DB
const connectDB = async () => {
    await mongoose.connect('mongodb+srv://2324802010326_db_user:0353069285@cluster0.kw8yjco.mongodb.net/food-def');
    console.log("DB Connected");
}

// User schema (copy từ model)
const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: false },
    role: { type: String, enum: ["user", "staff", "admin"], default: "user" },
    isActive: { type: Boolean, default: true },
    cartData: { type: Object, default: {} },
    createdAt: { type: Date, default: Date.now }
}, { minimize: false });

const User = mongoose.model("user", userSchema);

const seedAdmin = async () => {
    try {
        await connectDB();
        
        // Kiểm tra admin đã tồn tại chưa
        const existingAdmin = await User.findOne({ email: "admin@food.com" });
        if (existingAdmin) {
            console.log("Admin đã tồn tại!");
            console.log("Email: admin@food.com");
            process.exit(0);
        }
        
        // Tạo admin mới
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash("admin123", salt);
        
        const admin = new User({
            name: "Admin",
            email: "admin@food.com",
            password: hashedPassword,
            role: "admin",
            isActive: true
        });
        
        await admin.save();
        
        console.log("✅ Tạo tài khoản admin thành công!");
        console.log("📧 Email: admin@food.com");
        console.log("🔑 Mật khẩu: admin123");
        console.log("⚠️  Hãy đổi mật khẩu sau khi đăng nhập!");
        
        process.exit(0);
    } catch (error) {
        console.error("Lỗi:", error);
        process.exit(1);
    }
}

seedAdmin();
