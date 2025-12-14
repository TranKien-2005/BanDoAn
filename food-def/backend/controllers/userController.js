/**
 * USER CONTROLLER - Xử lý đăng nhập, đăng ký
 * Hỗ trợ: đăng nhập thường, đăng ký, đăng nhập Google
 */

import userModel from "../models/userModel.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import validator from "validator";
import { OAuth2Client } from "google-auth-library";

// Khởi tạo Google OAuth client
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Tạo JWT token cho user
 * @param {string} id - User ID
 * @returns {string} JWT token (hết hạn sau 1 ngày)
 */
const createToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1d" });
};

/**
 * Đăng nhập bằng email/password
 * Kiểm tra: tài khoản tồn tại, mật khẩu đúng
 */
const loginUser = async (req, res) => {
    const { email, password } = req.body;
    
    try {
        // Tìm user theo email
        const user = await userModel.findOne({ email });

        // Kiểm tra user tồn tại
        if (!user) {
            return res.json({ success: false, message: "Tài khoản không tồn tại" });
        }

        // So sánh mật khẩu
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.json({ success: false, message: "Sai mật khẩu" });
        }

        // Tạo token và trả về
        const token = createToken(user._id);
        res.json({ success: true, token });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi đăng nhập" });
    }
};

/**
 * Đăng ký tài khoản mới
 * Validate: email hợp lệ, mật khẩu >= 8 ký tự, email chưa tồn tại
 */
const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        // Kiểm tra email đã tồn tại chưa
        const exists = await userModel.findOne({ email });
        if (exists) {
            return res.json({ success: false, message: "Tài khoản đã tồn tại" });
        }

        // Validate email và password
        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: "Vui lòng nhập email hợp lệ" });
        }
        if (password.length < 8) {
            return res.json({ success: false, message: "Mật khẩu phải có ít nhất 8 ký tự" });
        }

        // Mã hóa password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Tạo user mới
        const newUser = new userModel({
            name: name,
            email: email,
            password: hashedPassword
        });

        // Lưu vào database
        const user = await newUser.save();
        
        // Tạo token và trả về
        const token = createToken(user._id);
        res.json({ success: true, token });
        
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi đăng ký" });
    }
};

/**
 * Đăng nhập bằng Google
 * Xác thực Google token, tạo user mới nếu chưa có
 */
const googleLogin = async (req, res) => {
    const { credential } = req.body;
    
    try {
        // Xác thực Google token
        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });
        
        // Lấy thông tin từ Google
        const payload = ticket.getPayload();
        const { sub: googleId, email, name, picture } = payload;
        
        // Tìm user theo email
        let user = await userModel.findOne({ email });
        
        if (user) {
            // User đã tồn tại - cập nhật googleId nếu chưa có
            if (!user.googleId) {
                user.googleId = googleId;
                user.avatar = picture;
                await user.save();
            }
        } else {
            // Tạo user mới từ Google
            user = new userModel({
                name,
                email,
                googleId,
                avatar: picture,
                cartData: {}
            });
            await user.save();
        }
        
        // Tạo token và trả về
        const token = createToken(user._id);
        res.json({ success: true, token });
        
    } catch (error) {
        console.log("Google login error:", error);
        res.json({ success: false, message: "Đăng nhập Google thất bại" });
    }
};

export { loginUser, registerUser, googleLogin };