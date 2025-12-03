import express from "express";
import { 
    createVoucher, 
    listVouchers, 
    getActiveVouchers,
    validateVoucher, 
    useVoucher,
    updateVoucher, 
    deleteVoucher 
} from "../controllers/voucherController.js";

const voucherRouter = express.Router();

// Admin routes
voucherRouter.post("/create", createVoucher);
voucherRouter.get("/list", listVouchers);
voucherRouter.put("/update/:id", updateVoucher);
voucherRouter.delete("/delete/:id", deleteVoucher);

// User routes
voucherRouter.get("/active", getActiveVouchers);
voucherRouter.post("/validate", validateVoucher);
voucherRouter.post("/use", useVoucher);

export default voucherRouter;
