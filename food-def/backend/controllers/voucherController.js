/**
 * VOUCHER CONTROLLER - Quản lý mã giảm giá
 * Xử lý: tạo voucher, áp dụng, kiểm tra hợp lệ
 */

import voucherModel from "../models/voucherModel.js";

// Tạo voucher mới
const createVoucher = async (req, res) => {
    try {
        const { code, description, type, value, minOrder, maxDiscount, usageLimit, startDate, endDate } = req.body;
        
        // Kiểm tra mã đã tồn tại
        const existing = await voucherModel.findOne({ code: code.toUpperCase() });
        if (existing) {
            return res.json({ success: false, message: "Mã voucher đã tồn tại" });
        }

        const voucher = new voucherModel({
            code: code.toUpperCase(),
            description,
            type,
            value,
            minOrder: minOrder || 0,
            maxDiscount,
            usageLimit: usageLimit || 0,
            startDate: startDate || Date.now(),
            endDate
        });

        await voucher.save();
        res.json({ success: true, message: "Tạo voucher thành công", data: voucher });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi tạo voucher" });
    }
};

// Lấy danh sách voucher
const listVouchers = async (req, res) => {
    try {
        const vouchers = await voucherModel.find().sort({ createdAt: -1 });
        res.json({ success: true, data: vouchers });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi lấy danh sách voucher" });
    }
};

// Lấy voucher active (cho user)
const getActiveVouchers = async (req, res) => {
    try {
        const now = new Date();
        const vouchers = await voucherModel.find({
            isActive: true,
            startDate: { $lte: now },
            $or: [
                { endDate: { $gte: now } },
                { endDate: null }
            ]
        });
        res.json({ success: true, data: vouchers });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi lấy voucher" });
    }
};

// Validate voucher
const validateVoucher = async (req, res) => {
    try {
        const { code, orderAmount } = req.body;
        
        const voucher = await voucherModel.findOne({ 
            code: code.toUpperCase(),
            isActive: true 
        });

        if (!voucher) {
            return res.json({ success: false, message: "Mã voucher không hợp lệ" });
        }

        const now = new Date();
        if (voucher.startDate > now) {
            return res.json({ success: false, message: "Mã voucher chưa có hiệu lực" });
        }

        if (voucher.endDate && voucher.endDate < now) {
            return res.json({ success: false, message: "Mã voucher đã hết hạn" });
        }

        if (voucher.usageLimit > 0 && voucher.usedCount >= voucher.usageLimit) {
            return res.json({ success: false, message: "Mã voucher đã hết lượt sử dụng" });
        }

        if (orderAmount < voucher.minOrder) {
            return res.json({ 
                success: false, 
                message: `Đơn hàng tối thiểu ${voucher.minOrder}k để sử dụng mã này` 
            });
        }

        // Tính giảm giá
        let discount = 0;
        if (voucher.type === 'percent') {
            discount = Math.floor(orderAmount * voucher.value / 100);
            if (voucher.maxDiscount && discount > voucher.maxDiscount) {
                discount = voucher.maxDiscount;
            }
        } else if (voucher.type === 'fixed') {
            discount = voucher.value;
        }

        res.json({ 
            success: true, 
            data: {
                ...voucher.toObject(),
                discount
            }
        });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi validate voucher" });
    }
};

// Sử dụng voucher (tăng usedCount)
const useVoucher = async (req, res) => {
    try {
        const { code } = req.body;
        await voucherModel.findOneAndUpdate(
            { code: code.toUpperCase() },
            { $inc: { usedCount: 1 } }
        );
        res.json({ success: true });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi sử dụng voucher" });
    }
};

// Cập nhật voucher
const updateVoucher = async (req, res) => {
    try {
        const { id } = req.params;
        const voucher = await voucherModel.findByIdAndUpdate(id, req.body, { new: true });
        res.json({ success: true, data: voucher });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi cập nhật voucher" });
    }
};

// Xóa voucher
const deleteVoucher = async (req, res) => {
    try {
        const { id } = req.params;
        await voucherModel.findByIdAndDelete(id);
        res.json({ success: true, message: "Đã xóa voucher" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi xóa voucher" });
    }
};

export { 
    createVoucher, 
    listVouchers, 
    getActiveVouchers,
    validateVoucher, 
    useVoucher,
    updateVoucher, 
    deleteVoucher 
};
