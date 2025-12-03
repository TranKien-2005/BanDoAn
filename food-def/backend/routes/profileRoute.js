import express from "express";
import authMiddleware from "../middleware/auth.js";
import {
    getProfile,
    updateProfile,
    addAddress,
    updateAddress,
    deleteAddress,
    toggleFavorite,
    getFavorites
} from "../controllers/profileController.js";

const profileRouter = express.Router();

// Tất cả routes cần auth
profileRouter.post("/get", authMiddleware, getProfile);
profileRouter.post("/update", authMiddleware, updateProfile);
profileRouter.post("/address/add", authMiddleware, addAddress);
profileRouter.post("/address/update", authMiddleware, updateAddress);
profileRouter.post("/address/delete", authMiddleware, deleteAddress);
profileRouter.post("/favorite/toggle", authMiddleware, toggleFavorite);
profileRouter.post("/favorites", authMiddleware, getFavorites);

export default profileRouter;
