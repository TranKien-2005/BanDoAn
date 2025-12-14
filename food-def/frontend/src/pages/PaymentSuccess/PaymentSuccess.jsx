import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import './PaymentSuccess.css';

const PaymentSuccess = () => {
    const [searchParams] = useSearchParams();
    const success = searchParams.get("success");
    const orderId = searchParams.get("orderId");
    const { url, token } = useContext(StoreContext);
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        // Đợi một chút để token được load từ localStorage
        const timer = setTimeout(() => {
            verifyAndGetOrder();
        }, 500);
        
        return () => clearTimeout(timer);
    }, [token]);

    const verifyAndGetOrder = async () => {
        try {
            // Lấy token từ localStorage nếu context chưa có
            const authToken = token || localStorage.getItem("token");
            
            // Verify payment first
            const verifyResponse = await axios.post(url + "/api/order/verify", { success, orderId });
            
            if (verifyResponse.data.success && success === "true") {
                // Get order details
                if (authToken) {
                    const orderResponse = await axios.get(`${url}/api/order/detail/${orderId}`, {
                        headers: { token: authToken }
                    });
                    
                    if (orderResponse.data.success) {
                        setOrder(orderResponse.data.data);
                    } else {
                        setError(true);
                    }
                } else {
                    // Nếu không có token, vẫn hiển thị thành công cơ bản
                    setOrder({ 
                        _id: orderId, 
                        status: "Xác nhận đơn hàng",
                        items: [],
                        amount: 0
                    });
                }
            } else {
                navigate("/");
            }
        } catch (error) {
            console.log("Error:", error);
            setError(true);
        } finally {
            setLoading(false);
        }
    };

    const handleViewOrder = () => {
        navigate(`/order-detail/${orderId}`);
    };

    const handleContinueShopping = () => {
        navigate("/");
    };

    if (loading) {
        return (
            <div className='payment-loading'>
                <div className="spinner"></div>
                <p>Đang xử lý thanh toán...</p>
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className='payment-error'>
                <div className="error-container">
                    <div className="success-icon">
                        <div className="checkmark">✓</div>
                    </div>
                    <h2>Thanh toán thành công!</h2>
                    <p>Đơn hàng của bạn đã được xác nhận.</p>
                    <div className="action-buttons">
                        <button className="btn-primary" onClick={() => navigate("/myorders")}>
                            Xem đơn hàng của tôi
                        </button>
                        <button className="btn-secondary" onClick={() => navigate("/")}>
                            Về trang chủ
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className='payment-success'>
            <div className="success-container">
                <div className="success-icon">
                    <div className="checkmark">✓</div>
                </div>
                
                <h1>Thanh toán thành công!</h1>
                <p className="success-message">
                    Cảm ơn bạn đã đặt hàng. Đơn hàng của bạn đã được xác nhận và đang được xử lý.
                </p>

                <div className="order-summary">
                    <h3>Thông tin đơn hàng</h3>
                    <div className="order-info">
                        <div className="info-row">
                            <span>Mã đơn hàng:</span>
                            <span className="order-code">
                                {order.orderCode || `#${order._id?.slice(-6).toUpperCase()}`}
                            </span>
                        </div>
                        <div className="info-row">
                            <span>Tổng tiền:</span>
                            <span className="total-amount">{order.amount}.000 VND</span>
                        </div>
                        <div className="info-row">
                            <span>Số món:</span>
                            <span>{order.items.length} món</span>
                        </div>
                        <div className="info-row">
                            <span>Trạng thái:</span>
                            <span className="status">{order.status}</span>
                        </div>
                    </div>
                </div>

                <div className="order-items-preview">
                    <h4>Sản phẩm đã đặt:</h4>
                    <div className="items-list">
                        {order.items.slice(0, 3).map((item, index) => (
                            <div key={index} className="item-preview">
                                <img src={`${url}/images/${item.image}`} alt={item.name} />
                                <div className="item-details">
                                    <span className="item-name">{item.name}</span>
                                    <span className="item-quantity">x{item.quantity}</span>
                                </div>
                            </div>
                        ))}
                        {order.items.length > 3 && (
                            <div className="more-items">
                                +{order.items.length - 3} món khác
                            </div>
                        )}
                    </div>
                </div>

                <div className="delivery-estimate">
                    <div className="estimate-box">
                        <h4>🚚 Thời gian giao hàng dự kiến</h4>
                        <p>30-45 phút</p>
                        <small>Chúng tôi sẽ liên hệ với bạn khi đơn hàng được chuẩn bị xong</small>
                    </div>
                </div>

                <div className="action-buttons">
                    <button className="btn-primary" onClick={handleViewOrder}>
                        Xem chi tiết đơn hàng
                    </button>
                    <button className="btn-secondary" onClick={handleContinueShopping}>
                        Tiếp tục mua sắm
                    </button>
                </div>

                <div className="contact-info">
                    <p>Cần hỗ trợ? Liên hệ với chúng tôi:</p>
                    <p>📞 Hotline: 1900-1234</p>
                    <p>💬 Chat trực tuyến</p>
                </div>
            </div>
        </div>
    );
};

export default PaymentSuccess;