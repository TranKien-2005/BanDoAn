import express from "express";
import { 
    getStaffList, 
    addStaff, 
    updateStaff, 
    resetStaffPassword, 
    deleteStaff, 
    adminLogin,
    getCurrentUser 
} from "../controllers/staffController.js";
import authMiddleware, { adminMiddleware, staffMiddleware } from "../middleware/auth.js";

const staffRouter = express.Router();

// Đăng nhập admin/staff (không cần auth)
staffRouter.post("/login", adminLogin);

// Lấy thông tin user hiện tại (cần auth)
staffRouter.get("/me", authMiddleware, getCurrentUser);

// Các route quản lý nhân viên (chỉ admin)
staffRouter.get("/list", authMiddleware, adminMiddleware, getStaffList);
staffRouter.post("/add", authMiddleware, adminMiddleware, addStaff);
staffRouter.post("/update", authMiddleware, adminMiddleware, updateStaff);
staffRouter.post("/reset-password", authMiddleware, adminMiddleware, resetStaffPassword);
staffRouter.post("/delete", authMiddleware, adminMiddleware, deleteStaff);

export default staffRouter;
