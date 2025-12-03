import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const placeOrder = async (req, res) => {
    const frontend_url = process.env.FRONTEND_URL || "http://localhost:5174";

    try {
        const newOrder = new orderModel({
            userId: req.body.userId,
            items: req.body.items,
            amount: req.body.amount,
            address: req.body.address
        });
        await newOrder.save();
        await userModel.findByIdAndUpdate(req.body.userId, { cartData: {} });

        const line_items = req.body.items.map((item) => ({
            price_data: {
                currency: "vnd",
                product_data: {
                    name: item.name
                },
                unit_amount: item.price * 1000
            },
            quantity: item.quantity
        }));

        line_items.push({
            price_data: {
                currency: "vnd",
                product_data: {
                    name: "Phí Giao Hàng"
                },
                unit_amount: 20000
            },
            quantity: 1
        });

        const session = await stripe.checkout.sessions.create({
            line_items: line_items,
            mode: 'payment',
            success_url: `${frontend_url}/verify?success=true&orderId=${newOrder._id}`,
            cancel_url: `${frontend_url}/verify?success=false&orderId=${newOrder._id}`
        });

        res.json({ success: true, session_url: session.url });

    } catch (error) {
        console.error("Lỗi khi tạo đơn hàng:", error);
        res.json({ success: false, message: "Lỗi khi tạo đơn hàng" });
    }
} 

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

const userOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({ userId: req.body.userId }).sort({ createdAt: -1 });
        res.json({ success: true, data: orders })
    } catch (error) {
        console.error("Lỗi khi lấy đơn hàng:", error);
        res.json({ success: false, message: "Lỗi khi lấy đơn hàng" })
    }
}

const listOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({}).sort({ createdAt: -1 });
        res.json({ success: true, data: orders })
    } catch (error) {
        console.error("Lỗi khi lấy danh sách đơn hàng:", error);
        res.json({ success: false, message: "Lỗi khi lấy danh sách đơn hàng" })
    }
}

const updateStatus = async (req, res) => {
    try {
        await orderModel.findByIdAndUpdate(req.body.orderId,{ status: req.body.status })
        res.json({ success: true, message: "Đã cập nhật trạng thái" })
    } catch (error) {
        console.error("Lỗi khi cập nhật trạng thái:", error);
        res.json({ success: false, message: "Lỗi khi cập nhật trạng thái" })
    }
}

// Cập nhật mã cho các đơn hàng chưa có mã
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

// Tìm đơn hàng theo mã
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

// Hủy đơn hàng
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

        // Chỉ cho phép hủy nếu đơn chưa giao
        if (order.status === "Đã giao hàng") {
            return res.json({ success: false, message: "Không thể hủy đơn hàng đã giao" });
        }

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

export {placeOrder, verifyOrder, userOrders, listOrders, updateStatus, updateOrderCodes, findOrderByCode, cancelOrder}
