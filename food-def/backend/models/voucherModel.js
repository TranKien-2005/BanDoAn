/**
 * VOUCHER MODEL - Schema mã giảm giá
 * Lưu trữ: mã, loại giảm giá, điều kiện, thời hạn
 */

import mongoose from "mongoose";

const voucherSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true, uppercase: true },
    description: { type: String, required: true },
    type: { type: String, enum: ['percent', 'fixed', 'freeship'], required: true },
    value: { type: Number, required: true }, // % hoặc số tiền
    minOrder: { type: Number, default: 0 }, // Đơn tối thiểu
    maxDiscount: { type: Number }, // Giảm tối đa (cho percent)
    usageLimit: { type: Number, default: 0 }, // 0 = unlimited
    usedCount: { type: Number, default: 0 },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    isActive: { type: Boolean, default: true },
    createdBy: { type: String, default: 'admin' }
}, { timestamps: true });

const voucherModel = mongoose.models.voucher || mongoose.model("voucher", voucherSchema);

export default voucherModel;
