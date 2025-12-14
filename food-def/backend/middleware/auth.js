/**
 * AUTH MIDDLEWARE - Xác thực và phân quyền
 * - authMiddleware: Kiểm tra đăng nhập (token hợp lệ)
 * - adminMiddleware: Chỉ cho phép admin
 * - staffMiddleware: Cho phép admin hoặc staff
 */

import jwt from "jsonwebtoken";
import userModel from "../models/userModel.js";

/**
 * Middleware xác thực đăng nhập
 * Kiểm tra token trong header và giải mã để lấy userId
 */
const authMiddleware = async (req, res, next) => {
    const { token } = req.headers;

    // Chưa có token = chưa đăng nhập
    if (!token) {
        return res.json({ success: false, message: "Chưa đăng nhập, vui lòng đăng nhập lại" });
    }

    try {
        // Xử lý token (bỏ prefix "Bearer " nếu có)
        let tokenValue = token;
        if (token.startsWith('Bearer ')) {
            tokenValue = token.slice(7);
        }
        
        // Giải mã token
        const token_decode = jwt.verify(tokenValue, process.env.JWT_SECRET);
        
        // Gắn userId vào request để các handler sau sử dụng
        if (!req.body) req.body = {};
        req.body.userId = token_decode.id;
        req.userId = token_decode.id;
        
        next();
    } catch (error) {
        console.log("JWT Error:", error.message);
        res.json({ success: false, message: "Lỗi xác thực, vui lòng đăng nhập lại" });
    }
};

/**
 * Middleware kiểm tra quyền ADMIN
 * Chỉ cho phép user có role = "admin" đi tiếp
 * Phải dùng sau authMiddleware
 */
const adminMiddleware = async (req, res, next) => {
    try {
        const userId = req.userId || req.body.userId;
        const user = await userModel.findById(userId);
        
        // Kiểm tra user tồn tại
        if (!user) {
            return res.json({ success: false, message: "Không tìm thấy tài khoản" });
        }
        
        // Kiểm tra tài khoản còn active
        if (!user.isActive) {
            return res.json({ success: false, message: "Tài khoản đã bị vô hiệu hóa" });
        }
        
        // Kiểm tra quyền admin
        if (user.role !== "admin") {
            return res.json({ success: false, message: "Bạn không có quyền thực hiện thao tác này" });
        }
        
        req.userRole = user.role;
        next();
    } catch (error) {
        console.log("Admin middleware error:", error.message);
        res.json({ success: false, message: "Lỗi xác thực quyền" });
    }
};

/**
 * Middleware kiểm tra quyền STAFF hoặc ADMIN
 * Cho phép cả admin và staff đi tiếp
 * Phải dùng sau authMiddleware
 */
const staffMiddleware = async (req, res, next) => {
    try {
        const userId = req.userId || req.body.userId;
        const user = await userModel.findById(userId);
        
        // Kiểm tra user tồn tại
        if (!user) {
            return res.json({ success: false, message: "Không tìm thấy tài khoản" });
        }
        
        // Kiểm tra tài khoản còn active
        if (!user.isActive) {
            return res.json({ success: false, message: "Tài khoản đã bị vô hiệu hóa" });
        }
        
        // Kiểm tra quyền (admin hoặc staff)
        if (user.role !== "admin" && user.role !== "staff") {
            return res.json({ success: false, message: "Bạn không có quyền thực hiện thao tác này" });
        }
        
        req.userRole = user.role;
        next();
    } catch (error) {
        console.log("Staff middleware error:", error.message);
        res.json({ success: false, message: "Lỗi xác thực quyền" });
    }
};

export default authMiddleware;
export { adminMiddleware, staffMiddleware };
