/**
 * SERVER.JS - Entry point của backend
 * Khởi tạo: Express server, Socket.IO, routes, middleware
 * Xử lý: API endpoints, real-time chat
 */

/**
 * SERVER.JS - Entry point của backend
 * Khởi tạo: Express server, Socket.IO, routes, middleware
 * Xử lý: API endpoints, real-time chat
 */

import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";
import { connectDB } from "./config/db.js";
import 'dotenv/config.js';

// Import các routes
import foodRouter from "./routes/foodRoute.js";
import userRouter from "./routes/userRoute.js";
import cartRouter from "./routes/cartRoute.js";
import orderRouter from "./routes/orderRoute.js";
import profileRouter from "./routes/profileRoute.js";
import reviewRouter from "./routes/reviewRoute.js";
import chatRouter from "./routes/chatRoute.js";
import voucherRouter from "./routes/voucherRoute.js";
import staffRouter from "./routes/staffRoute.js";

// Import models
import chatModel from "./models/chatModel.js";

console.log(process.env.JWT_SECRET);

// === KHỞI TẠO SERVER ===
const app = express();
const port = 4000;

// Tạo HTTP server để hỗ trợ Socket.IO
const server = http.createServer(app);

// Cấu hình Socket.IO cho real-time chat
const io = new Server(server, {
    cors: {
        origin: ["http://localhost:5173", "http://localhost:5174"], // Frontend URLs
        methods: ["GET", "POST"]
    }
});

// === BIẾN TOÀN CỤC ===
let onlineAdmins = new Set();      // Danh sách admin đang online
let adminSockets = new Map();      // Map adminId -> socketId

// === MIDDLEWARE ===
app.use(express.json());           // Parse JSON requests
app.use(cors());                   // Enable CORS

// Kết nối database
connectDB();

// === ROUTES ===
app.use("/api/food", foodRouter);        // Quản lý món ăn
app.use("/images", express.static('uploads')); // Serve static images
app.use("/api/user", userRouter);        // Đăng nhập/đăng ký
app.use("/api/cart", cartRouter);        // Giỏ hàng
app.use("/api/order", orderRouter);      // Đơn hàng
app.use("/api/profile", profileRouter);  // Hồ sơ người dùng
app.use("/api/review", reviewRouter);    // Đánh giá
app.use("/api/chat", chatRouter);        // Chat
app.use("/api/voucher", voucherRouter);  // Voucher/mã giảm giá
app.use("/api/staff", staffRouter);      // Quản lý nhân viên

// === API ENDPOINTS ===

/**
 * Kiểm tra trạng thái admin online
 */
app.get("/api/chat/admin-status", (req, res) => {
    res.json({ 
        success: true, 
        online: onlineAdmins.size > 0,
        count: onlineAdmins.size 
    });
});

// === SOCKET.IO EVENTS ===

/**
 * Xử lý kết nối Socket.IO
 * Hỗ trợ: chat real-time, thông báo admin online
 */
io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    /**
     * Admin tham gia hệ thống
     */
    socket.on("admin_join", (adminId) => {
        onlineAdmins.add(adminId);
        adminSockets.set(adminId, socket.id);
        socket.join("admins");
        io.emit("admin_status", { online: true, count: onlineAdmins.size });
        console.log("Admin joined:", adminId);
    });

    /**
     * User tham gia phòng chat
     */
    socket.on("join_chat", (sessionId) => {
        socket.join(sessionId);
        console.log("User joined chat:", sessionId);
    });

    /**
     * Gửi tin nhắn
     * Lưu vào DB và broadcast đến các client
     */
    socket.on("send_message", async (data) => {
        const { sessionId, message } = data;
        
        try {
            // Tìm và cập nhật chat session
            const chat = await chatModel.findOne({ sessionId });
            if (chat) {
                chat.messages.push(message);
                chat.lastMessage = new Date();
                chat.lastMessagePreview = message.content?.slice(0, 50) || '[Hình ảnh]';
                
                // Cập nhật số tin nhắn chưa đọc
                if (message.sender === 'user') {
                    chat.unreadByAdmin += 1;
                    if (chat.status === 'closed') {
                        chat.status = 'waiting';
                    }
                } else if (message.sender === 'admin') {
                    chat.unreadByUser += 1;
                    if (chat.status === 'waiting') {
                        chat.status = 'active';
                    }
                }
                
                await chat.save();
                
                // Gửi tin nhắn đến phòng chat
                io.to(sessionId).emit("new_message", { sessionId, message });
                
                // Thông báo cho admin
                io.to("admins").emit("chat_updated", chat);
            }
        } catch (error) {
            console.log("Error sending message:", error);
            socket.emit("message_error", { error: "Gửi tin nhắn thất bại" });
        }
    });

    /**
     * Hiển thị trạng thái "đang gõ"
     */
    socket.on("typing", (data) => {
        socket.to(data.sessionId).emit("user_typing", data);
    });

    /**
     * Admin đánh dấu đã đọc tin nhắn
     */
    socket.on("mark_read", async (sessionId) => {
        try {
            await chatModel.findOneAndUpdate(
                { sessionId },
                { unreadByAdmin: 0 }
            );
            io.to("admins").emit("chat_read", sessionId);
        } catch (error) {
            console.log(error);
        }
    });

    /**
     * Admin nhận phụ trách chat
     */
    socket.on("assign_chat", async (data) => {
        const { sessionId, adminId, adminName } = data;
        try {
            const chat = await chatModel.findOneAndUpdate(
                { sessionId },
                { 
                    assignedAdmin: adminId, 
                    assignedAdminName: adminName,
                    status: 'active'
                },
                { new: true }
            );
            
            // Thêm tin nhắn hệ thống
            const systemMsg = {
                sender: 'system',
                content: `${adminName} đã tham gia hỗ trợ`,
                type: 'system',
                timestamp: new Date()
            };
            chat.messages.push(systemMsg);
            await chat.save();
            
            io.to(sessionId).emit("new_message", { sessionId, message: systemMsg });
            io.to("admins").emit("chat_updated", chat);
        } catch (error) {
            console.log(error);
        }
    });

    /**
     * Đóng chat
     */
    socket.on("close_chat", async (sessionId) => {
        try {
            const chat = await chatModel.findOneAndUpdate(
                { sessionId },
                { status: 'closed' },
                { new: true }
            );
            
            const systemMsg = {
                sender: 'system',
                content: 'Cuộc hội thoại đã kết thúc',
                type: 'system',
                timestamp: new Date()
            };
            chat.messages.push(systemMsg);
            await chat.save();
            
            io.to(sessionId).emit("chat_closed", sessionId);
            io.to("admins").emit("chat_updated", chat);
        } catch (error) {
            console.log(error);
        }
    });

    /**
     * Xử lý ngắt kết nối
     * Xóa admin khỏi danh sách online
     */
    socket.on("disconnect", () => {
        // Tìm và xóa admin nếu là admin
        for (let [adminId, socketId] of adminSockets) {
            if (socketId === socket.id) {
                onlineAdmins.delete(adminId);
                adminSockets.delete(adminId);
                io.emit("admin_status", { online: onlineAdmins.size > 0, count: onlineAdmins.size });
                break;
            }
        }
        console.log("User disconnected:", socket.id);
    });
});

// === ROUTES CƠ BẢN ===

/**
 * Health check endpoint
 */
app.get("/", (req, res) => {
    res.send("API Working");
});

// === KHỞI ĐỘNG SERVER ===
server.listen(port, () => {
    console.log(`Server started on http://localhost:${port}`);
});