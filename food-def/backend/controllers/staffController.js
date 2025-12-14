/**
 * STAFF CONTROLLER - Quản lý nhân viên
 * Xử lý: CRUD nhân viên, đăng nhập admin/staff, phân quyền
 */

import userModel from "../models/userModel.js";
import bcrypt from "bcrypt";
import validator from "validator";
import jwt from "jsonwebtoken";

/**
 * Tạo JWT token cho admin/staff
 * @param {string} id - User ID
 * @param {string} role - Vai trò (admin/staff)
 */
const createToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "1d" });
};

/**
 * Lấy danh sách nhân viên (staff + admin)
 * Không trả về password
 */
const getStaffList = async (req, res) => {
    try {
        const staffList = await userModel.find(
            { role: { $in: ["staff", "admin"] } },
            { password: 0 }
        ).sort({ createdAt: -1 });
        
        res.json({ success: true, data: staffList });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi lấy danh sách nhân viên" });
    }
};

/**
 * Thêm nhân viên mới
 * Validate: email, password (min 8 ký tự), role (staff/admin)
 */
const addStaff = async (req, res) => {
    const { name, email, password, role } = req.body;
    
    try {
        // Kiểm tra email trùng
        const exists = await userModel.findOne({ email });
        if (exists) {
            return res.json({ success: false, message: "Email đã được sử dụng" });
        }
        
        // Validate dữ liệu
        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: "Email không hợp lệ" });
        }
        if (password.length < 8) {
            return res.json({ success: false, message: "Mật khẩu phải có ít nhất 8 ký tự" });
        }
        if (!["staff", "admin"].includes(role)) {
            return res.json({ success: false, message: "Vai trò không hợp lệ" });
        }
        
        // Mã hóa password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        // Tạo nhân viên mới
        const newStaff = new userModel({
            name,
            email,
            password: hashedPassword,
            role,
            isActive: true
        });
        
        await newStaff.save();
        res.json({ success: true, message: "Thêm nhân viên thành công" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi thêm nhân viên" });
    }
};

/**
 * Cập nhật thông tin nhân viên
 * Có thể cập nhật: name, email, role, isActive
 */
const updateStaff = async (req, res) => {
    const { staffId, name, email, role, isActive } = req.body;
    
    try {
        const staff = await userModel.findById(staffId);
        if (!staff) {
            return res.json({ success: false, message: "Không tìm thấy nhân viên" });
        }
        
        // Kiểm tra email trùng (nếu đổi email)
        if (email !== staff.email) {
            const emailExists = await userModel.findOne({ email, _id: { $ne: staffId } });
            if (emailExists) {
                return res.json({ success: false, message: "Email đã được sử dụng" });
            }
        }
        
        // Cập nhật thông tin
        staff.name = name || staff.name;
        staff.email = email || staff.email;
        staff.role = role || staff.role;
        staff.isActive = isActive !== undefined ? isActive : staff.isActive;
        staff.updatedAt = new Date();
        
        await staff.save();
        res.json({ success: true, message: "Cập nhật thành công" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi cập nhật nhân viên" });
    }
};

/**
 * Đổi mật khẩu nhân viên (admin thực hiện)
 */
const resetStaffPassword = async (req, res) => {
    const { staffId, newPassword } = req.body;
    
    try {
        if (newPassword.length < 8) {
            return res.json({ success: false, message: "Mật khẩu phải có ít nhất 8 ký tự" });
        }
        
        // Mã hóa password mới
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);
        
        await userModel.findByIdAndUpdate(staffId, { 
            password: hashedPassword,
            updatedAt: new Date()
        });
        
        res.json({ success: true, message: "Đổi mật khẩu thành công" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi đổi mật khẩu" });
    }
};

/**
 * Xóa nhân viên
 */
const deleteStaff = async (req, res) => {
    const { staffId } = req.body;
    
    try {
        const staff = await userModel.findById(staffId);
        if (!staff) {
            return res.json({ success: false, message: "Không tìm thấy nhân viên" });
        }
        
        await userModel.findByIdAndDelete(staffId);
        res.json({ success: true, message: "Xóa nhân viên thành công" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi xóa nhân viên" });
    }
};

/**
 * Đăng nhập cho admin/staff
 * Kiểm tra: tài khoản tồn tại, quyền truy cập, trạng thái active, mật khẩu
 */
const adminLogin = async (req, res) => {
    const { email, password } = req.body;
    
    try {
        const user = await userModel.findOne({ email });
        
        // Kiểm tra tài khoản
        if (!user) {
            return res.json({ success: false, message: "Tài khoản không tồn tại" });
        }
        
        // Kiểm tra quyền (chỉ admin/staff mới được đăng nhập)
        if (user.role !== "admin" && user.role !== "staff") {
            return res.json({ success: false, message: "Bạn không có quyền truy cập" });
        }
        
        // Kiểm tra trạng thái active
        if (!user.isActive) {
            return res.json({ success: false, message: "Tài khoản đã bị vô hiệu hóa" });
        }
        
        // Kiểm tra mật khẩu
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.json({ success: false, message: "Sai mật khẩu" });
        }
        
        // Tạo token và trả về thông tin
        const token = createToken(user._id, user.role);
        
        res.json({ 
            success: true, 
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                avatar: user.avatar
            }
        });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi đăng nhập" });
    }
};

/**
 * Lấy thông tin user đang đăng nhập
 */
const getCurrentUser = async (req, res) => {
    try {
        const userId = req.userId || req.body.userId;
        const user = await userModel.findById(userId, { password: 0 });
        
        if (!user) {
            return res.json({ success: false, message: "Không tìm thấy tài khoản" });
        }
        
        res.json({ 
            success: true, 
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                avatar: user.avatar,
                isActive: user.isActive
            }
        });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi lấy thông tin" });
    }
};

export { 
    getStaffList,       // Danh sách nhân viên
    addStaff,           // Thêm nhân viên
    updateStaff,        // Cập nhật nhân viên
    resetStaffPassword, // Đổi mật khẩu
    deleteStaff,        // Xóa nhân viên
    adminLogin,         // Đăng nhập admin
    getCurrentUser      // Lấy thông tin user
};
