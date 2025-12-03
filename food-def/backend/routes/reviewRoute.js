import express from "express";
import authMiddleware from "../middleware/auth.js";
import {
    createReview,
    getFoodReviews,
    getUserReviews,
    reportReview,
    getAllReviews,
    moderateReview
} from "../controllers/reviewController.js";

const reviewRouter = express.Router();

// User routes
reviewRouter.post("/create", authMiddleware, createReview);
reviewRouter.post("/food", getFoodReviews); // Public
reviewRouter.post("/user", authMiddleware, getUserReviews);
reviewRouter.post("/report", authMiddleware, reportReview);

// Admin routes
reviewRouter.get("/all", getAllReviews);
reviewRouter.post("/moderate", moderateReview);

export default reviewRouter;
