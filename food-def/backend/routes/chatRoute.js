import express from "express";
import { 
    getOrCreateChat, 
    sendMessage, 
    getMessages, 
    getUserChatHistory,
    getAllChats, 
    markAsRead,
    markAsReadByUser,
    closeChat,
    assignAdmin,
    addTag,
    removeTag,
    getStats,
    updateNotes,
    rateChat
} from "../controllers/chatController.js";

const chatRouter = express.Router();

// User routes
chatRouter.post("/create", getOrCreateChat);
chatRouter.post("/send", sendMessage);
chatRouter.get("/messages/:sessionId", getMessages);
chatRouter.get("/history/:userId", getUserChatHistory);
chatRouter.put("/user-read/:sessionId", markAsReadByUser);

// Admin routes
chatRouter.get("/all", getAllChats);
chatRouter.put("/read/:sessionId", markAsRead);
chatRouter.put("/close/:sessionId", closeChat);
chatRouter.put("/assign/:sessionId", assignAdmin);
chatRouter.put("/tag/:sessionId", addTag);
chatRouter.delete("/tag/:sessionId", removeTag);
chatRouter.put("/notes/:sessionId", updateNotes);
chatRouter.get("/stats", getStats);
chatRouter.post("/rate", rateChat);

export default chatRouter;
