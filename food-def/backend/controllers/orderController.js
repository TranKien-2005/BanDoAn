/**
 * ORDER CONTROLLER - Quản lý đơn hàng
 * Xử lý: tạo đơn, thanh toán, cập nhật trạng thái, hủy đơn, mua lại
 */

/**
 * ORDER CONTROLLER - Quản lý đơn hàng
 * Xử lý: tạo đơn, thanh toán, cập nhật trạng thái, hủy đơn, mua lại
 */

import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/**
 * Tạo đơn hàng mới và chuyển đến trang thanh toán Stripe
 */
const placeOrder = async (req, res) => {
    const frontend_url = process.env.FRONTEND_URL || "http://localhost:5174";

    try {
        // Tạo đơn hàng mới trong database
        const newOrder = new orderModel({
            userId: req.body.userId,
            items: req.body.items,
            amount: req.body.amount,
            address: req.body.address
        });
        await newOrder.save();
        
        // Xóa giỏ hàng sau khi đặt
        await userModel.findByIdAndUpdate(req.body.userId, { cartData: {} });

        // Tạo danh sách sản phẩm cho Stripe
        const line_items = req.body.items.map((item) => ({
            price_data: {
                currency: "vnd",
                product_data: { name: item.name },
                unit_amount: item.price * 1000
            },
            quantity: item.quantity
        }));

        // Thêm phí giao hàng
        line_items.push({
            price_data: {
                currency: "vnd",
                product_data: { name: "Phí Giao Hàng" },
                unit_amount: 20000
            },
            quantity: 1
        });

        // Tạo phiên thanh toán Stripe
        const session = await stripe.checkout.sessions.create({
            line_items: line_items,
            mode: 'payment',
            success_url: `${frontend_url}/payment-success?success=true&orderId=${newOrder._id}`,
            cancel_url: `${frontend_url}/verify?success=false&orderId=${newOrder._id}`
        });

        res.json({ success: true, session_url: session.url });

    } catch (error) {
        console.error("Lỗi khi tạo đơn hàng:", error);
        res.json({ success: false, message: "Lỗi khi tạo đơn hàng" });
    }
}

/**
 * Xác nhận thanh toán từ Stripe
 * - Thành công: cập nhật payment = true
 * - Thất bại: xóa đơn hàng
 */
const verifyOrder = async (req, res) => {
    const { orderId, success } = req.body;
    try {
        if (success === "true") {
            await orderModel.findByIdAndUpdate(orderId, { payment: true });
            res.json({ success: true, message: "Đã thanh toán" });
        } else {
            await orderModel.findByIdAndDelete(orderId);
            res.json({ success: false, message: "Chưa thanh toán" });
        }
    } catch (error) {
        console.error("Lỗi khi xác thực đơn hàng:", error);
        res.json({ success: false, message: "Lỗi xác thực đơn hàng" });
    }
}

/**
 * Lấy danh sách đơn hàng của user (sắp xếp mới nhất trước)
 */
const userOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({ userId: req.body.userId }).sort({ createdAt: -1 });
        res.json({ success: true, data: orders });
    } catch (error) {
        console.error("Lỗi khi lấy đơn hàng:", error);
        res.json({ success: false, message: "Lỗi khi lấy đơn hàng" });
    }
}

/**
 * Lấy tất cả đơn hàng (dành cho admin)
 */
const listOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({}).sort({ createdAt: -1 });
        res.json({ success: true, data: orders });
    } catch (error) {
        console.error("Lỗi khi lấy danh sách đơn hàng:", error);
        res.json({ success: false, message: "Lỗi khi lấy danh sách đơn hàng" });
    }
}

/**
 * Cập nhật trạng thái đơn hàng (admin)
 * Lưu lịch sử thay đổi trạng thái
 */
const updateStatus = async (req, res) => {
    try {
        const { orderId, status, note } = req.body;
        
        const order = await orderModel.findById(orderId);
        if (!order) {
            return res.json({ success: false, message: "Không tìm thấy đơn hàng" });
        }
        
        // Lưu vào lịch sử trạng thái
        order.statusHistory.push({
            status: status,
            timestamp: new Date(),
            note: note || ''
        });
        
        order.status = status;
        await order.save();
        
        res.json({ success: true, message: "Đã cập nhật trạng thái" });
    } catch (error) {
        console.error("Lỗi khi cập nhật trạng thái:", error);
        res.json({ success: false, message: "Lỗi khi cập nhật trạng thái" });
    }
}

/**
 * Tạo mã đơn hàng cho các đơn cũ chưa có mã
 * Format: DH + ngày + số thứ tự (VD: DH2412140001)
 */
const updateOrderCodes = async (req, res) => {
    try {
        const orders = await orderModel.find({ orderCode: { $exists: false } }).sort({ date: 1 });
        
        for (let i = 0; i < orders.length; i++) {
            const order = orders[i];
            const date = new Date(order.date);
            const dateStr = date.toISOString().slice(2,10).replace(/-/g,'');
            order.orderCode = `DH${dateStr}${String(i + 1).padStart(4, '0')}`;
            await order.save();
        }

        res.json({ success: true, message: `Đã cập nhật mã cho ${orders.length} đơn hàng` });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi cập nhật mã đơn hàng" });
    }
}

/**
 * Tìm đơn hàng theo mã hoặc ID
 */
const findOrderByCode = async (req, res) => {
    try {
        const { code } = req.params;
        const order = await orderModel.findOne({ 
            $or: [
                { orderCode: code.toUpperCase() },
                { _id: code.length === 24 ? code : null }
            ]
        });
        
        if (order) {
            res.json({ success: true, data: order });
        } else {
            res.json({ success: false, message: "Không tìm thấy đơn hàng" });
        }
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi tìm đơn hàng" });
    }
}

/**
 * Hủy đơn hàng
 * - Chỉ hủy được khi chưa giao
 * - Lưu lý do và người hủy
 */
const cancelOrder = async (req, res) => {
    try {
        const { orderId, reason, cancelledBy } = req.body;
        
        const order = await orderModel.findById(orderId);
        if (!order) {
            return res.json({ success: false, message: "Không tìm thấy đơn hàng" });
        }

        if (order.isCancelled) {
            return res.json({ success: false, message: "Đơn hàng đã bị hủy trước đó" });
        }

        if (order.status === "Đã giao hàng") {
            return res.json({ success: false, message: "Không thể hủy đơn hàng đã giao" });
        }

        // Cập nhật thông tin hủy
        order.isCancelled = true;
        order.cancelReason = reason;
        order.cancelledAt = new Date();
        order.cancelledBy = cancelledBy || 'user';
        order.status = "Đã hủy";
        
        await order.save();
        
        res.json({ success: true, message: "Đã hủy đơn hàng", data: order });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi hủy đơn hàng" });
    }
};

/**
 * Lấy chi tiết 1 đơn hàng (chỉ lấy đơn của chính user đó)
 */
const getOrderDetail = async (req, res) => {
    try {
        const { orderId } = req.params;
        const userId = req.userId;
        
        const order = await orderModel.findOne({
            _id: orderId,
            userId: userId
        });
        
        if (!order) {
            return res.json({ success: false, message: "Không tìm thấy đơn hàng" });
        }
        
        res.json({ success: true, data: order });
    } catch (error) {
        console.error("Lỗi khi lấy chi tiết đơn hàng:", error);
        res.json({ success: false, message: "Lỗi khi lấy chi tiết đơn hàng" });
    }
}

/**
 * Xác nhận đã nhận hàng (user)
 * - Chỉ xác nhận được khi trạng thái là "Đã giao"
 * - Chuyển sang trạng thái "Hoàn thành"
 */
const confirmReceived = async (req, res) => {
    try {
        const { orderId } = req.body;
        const userId = req.userId;
        
        const order = await orderModel.findOne({
            _id: orderId,
            userId: userId
        });
        
        if (!order) {
            return res.json({ success: false, message: "Không tìm thấy đơn hàng" });
        }
        
        if (order.status !== "Đã giao") {
            return res.json({ success: false, message: "Đơn hàng chưa được giao" });
        }
        
        // Lưu lịch sử
        order.statusHistory.push({
            status: "Đã nhận hàng",
            timestamp: new Date(),
            note: "Khách hàng xác nhận đã nhận hàng"
        });
        
        order.status = "Hoàn thành";
        await order.save();
        
        res.json({ success: true, message: "Đã xác nhận nhận hàng" });
    } catch (error) {
        console.error("Lỗi khi xác nhận nhận hàng:", error);
        res.json({ success: false, message: "Lỗi khi xác nhận nhận hàng" });
    }
}

/**
 * Mua lại đơn hàng
 * - Thêm tất cả món từ đơn cũ vào giỏ hàng hiện tại
 */
const reorder = async (req, res) => {
    try {
        const { orderId } = req.body;
        const userId = req.userId;
        
        // Tìm đơn hàng cũ
        const order = await orderModel.findOne({
            _id: orderId,
            userId: userId
        });
        
        if (!order) {
            return res.json({ success: false, message: "Không tìm thấy đơn hàng" });
        }
        
        // Lấy thông tin user
        const user = await userModel.findById(userId);
        if (!user) {
            return res.json({ success: false, message: "Không tìm thấy người dùng" });
        }
        
        // Thêm các món vào giỏ hàng
        let cartData = user.cartData || {};
        for (const item of order.items) {
            const foodId = item._id.toString();
            if (cartData[foodId]) {
                cartData[foodId] += item.quantity; // Cộng thêm nếu đã có
            } else {
                cartData[foodId] = item.quantity; // Thêm mới
            }
        }
        
        user.cartData = cartData;
        user.markModified('cartData'); // Báo mongoose cập nhật object
        await user.save();
        
        res.json({ success: true, message: "Đã thêm vào giỏ hàng", cartData });
    } catch (error) {
        console.error("Lỗi khi mua lại:", error);
        res.json({ success: false, message: "Lỗi khi mua lại đơn hàng" });
    }
}

export {
    placeOrder,      // Tạo đơn hàng
    verifyOrder,     // Xác nhận thanh toán
    userOrders,      // Lấy đơn của user
    listOrders,      // Lấy tất cả đơn (admin)
    updateStatus,    // Cập nhật trạng thái
    updateOrderCodes,// Tạo mã đơn hàng
    findOrderByCode, // Tìm đơn theo mã
    cancelOrder,     // Hủy đơn
    getOrderDetail,  // Chi tiết đơn
    confirmReceived, // Xác nhận nhận hàng
    reorder          // Mua lại
}
