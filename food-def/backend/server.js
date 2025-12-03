import express from "express"
import cors from "cors"
import http from "http"
import { Server } from "socket.io"
import { connectDB } from "./config/db.js"
import foodRouter from "./routes/foodRoute.js"
import userRouter from "./routes/userRoute.js"
import 'dotenv/config.js'
import cartRouter from "./routes/cartRoute.js"
import orderRouter from "./routes/orderRoute.js"
import profileRouter from "./routes/profileRoute.js"
import reviewRouter from "./routes/reviewRoute.js"
import chatRouter from "./routes/chatRoute.js"
import voucherRouter from "./routes/voucherRoute.js"
import chatModel from "./models/chatModel.js"

console.log(process.env.JWT_SECRET)
const app = express()
const port = 4000

// Tạo HTTP server
const server = http.createServer(app)

// Socket.IO setup
const io = new Server(server, {
    cors: {
        origin: ["http://localhost:5173", "http://localhost:5174"],
        methods: ["GET", "POST"]
    }
})

// Lưu trạng thái admin online
let onlineAdmins = new Set()
let adminSockets = new Map() // adminId -> socketId

app.use(express.json())
app.use(cors())

connectDB();

app.use("/api/food", foodRouter)
app.use("/images", express.static('uploads'))
app.use("/api/user", userRouter)
app.use("/api/cart", cartRouter)
app.use("/api/order", orderRouter)
app.use("/api/profile", profileRouter)
app.use("/api/review", reviewRouter)
app.use("/api/chat", chatRouter)
app.use("/api/voucher", voucherRouter)

// API kiểm tra admin online
app.get("/api/chat/admin-status", (req, res) => {
    res.json({ 
        success: true, 
        online: onlineAdmins.size > 0,
        count: onlineAdmins.size 
    })
})

// Socket.IO events
io.on("connection", (socket) => {
    console.log("User connected:", socket.id)

    // Admin join
    socket.on("admin_join", (adminId) => {
        onlineAdmins.add(adminId)
        adminSockets.set(adminId, socket.id)
        socket.join("admins")
        io.emit("admin_status", { online: true, count: onlineAdmins.size })
        console.log("Admin joined:", adminId)
    })

    // User join chat room
    socket.on("join_chat", (sessionId) => {
        socket.join(sessionId)
        console.log("User joined chat:", sessionId)
    })

    // Gửi tin nhắn
    socket.on("send_message", async (data) => {
        const { sessionId, message } = data
        
        try {
            // Lưu vào DB
            const chat = await chatModel.findOne({ sessionId })
            if (chat) {
                chat.messages.push(message)
                chat.lastMessage = new Date()
                chat.lastMessagePreview = message.content?.slice(0, 50) || '[Hình ảnh]'
                
                if (message.sender === 'user') {
                    chat.unreadByAdmin += 1
                    if (chat.status === 'closed') {
                        chat.status = 'waiting'
                    }
                } else if (message.sender === 'admin') {
                    chat.unreadByUser += 1
                    if (chat.status === 'waiting') {
                        chat.status = 'active'
                    }
                }
                
                await chat.save()
                
                // Emit to room
                io.to(sessionId).emit("new_message", { sessionId, message })
                
                // Notify admins
                io.to("admins").emit("chat_updated", chat)
            }
        } catch (error) {
            console.log("Error sending message:", error)
            socket.emit("message_error", { error: "Gửi tin nhắn thất bại" })
        }
    })

    // Typing indicator
    socket.on("typing", (data) => {
        socket.to(data.sessionId).emit("user_typing", data)
    })

    // Admin đánh dấu đã đọc
    socket.on("mark_read", async (sessionId) => {
        try {
            await chatModel.findOneAndUpdate(
                { sessionId },
                { unreadByAdmin: 0 }
            )
            io.to("admins").emit("chat_read", sessionId)
        } catch (error) {
            console.log(error)
        }
    })

    // Admin nhận chat
    socket.on("assign_chat", async (data) => {
        const { sessionId, adminId, adminName } = data
        try {
            const chat = await chatModel.findOneAndUpdate(
                { sessionId },
                { 
                    assignedAdmin: adminId, 
                    assignedAdminName: adminName,
                    status: 'active'
                },
                { new: true }
            )
            
            // Thêm system message
            const systemMsg = {
                sender: 'system',
                content: `${adminName} đã tham gia hỗ trợ`,
                type: 'system',
                timestamp: new Date()
            }
            chat.messages.push(systemMsg)
            await chat.save()
            
            io.to(sessionId).emit("new_message", { sessionId, message: systemMsg })
            io.to("admins").emit("chat_updated", chat)
        } catch (error) {
            console.log(error)
        }
    })

    // Đóng chat
    socket.on("close_chat", async (sessionId) => {
        try {
            const chat = await chatModel.findOneAndUpdate(
                { sessionId },
                { status: 'closed' },
                { new: true }
            )
            
            const systemMsg = {
                sender: 'system',
                content: 'Cuộc hội thoại đã kết thúc',
                type: 'system',
                timestamp: new Date()
            }
            chat.messages.push(systemMsg)
            await chat.save()
            
            io.to(sessionId).emit("chat_closed", sessionId)
            io.to("admins").emit("chat_updated", chat)
        } catch (error) {
            console.log(error)
        }
    })

    // Disconnect
    socket.on("disconnect", () => {
        // Tìm và xóa admin nếu là admin
        for (let [adminId, socketId] of adminSockets) {
            if (socketId === socket.id) {
                onlineAdmins.delete(adminId)
                adminSockets.delete(adminId)
                io.emit("admin_status", { online: onlineAdmins.size > 0, count: onlineAdmins.size })
                break
            }
        }
        console.log("User disconnected:", socket.id)
    })
})

app.get("/", (req, res) => {
    res.send("API Working")
})

server.listen(port, () => {
    console.log(`Server started on http://localhost:${port}`)
})
