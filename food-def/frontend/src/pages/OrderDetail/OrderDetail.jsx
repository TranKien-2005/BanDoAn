/**
 * ORDER DETAIL - Trang chi tiết đơn hàng
 * Hiển thị: timeline trạng thái, thông tin đơn, sản phẩm, thanh toán
 * Chức năng: xác nhận nhận hàng, đánh giá, mua lại
 */

import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import './OrderDetail.css';

const OrderDetail = () => {
    // === HOOKS & STATE ===
    const { orderId } = useParams();                    // Lấy orderId từ URL
    const navigate = useNavigate();
    const { url, token, loadCartData } = useContext(StoreContext);
    
    const [order, setOrder] = useState(null);           // Dữ liệu đơn hàng
    const [loading, setLoading] = useState(true);       // Trạng thái loading
    const [showReview, setShowReview] = useState(false);// Hiện modal đánh giá
    const [reviewData, setReviewData] = useState({      // Dữ liệu đánh giá
        rating: 5,
        comment: '',
        tags: []
    });

    // Tags đánh giá có sẵn
    const reviewTags = ["Ngon", "Nóng hổi", "Đúng món", "Giao nhanh", "Đóng gói đẹp", "Phần lớn", "Giá hợp lý"];

    // === LOAD DỮ LIỆU ===
    useEffect(() => {
        const authToken = token || localStorage.getItem("token");
        if (authToken) {
            fetchOrderDetail(authToken);
        } else {
            // Đợi 500ms rồi thử lại (chờ token load)
            const timer = setTimeout(() => {
                const retryToken = token || localStorage.getItem("token");
                if (retryToken) {
                    fetchOrderDetail(retryToken);
                } else {
                    setLoading(false);
                    navigate('/myorders');
                }
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [orderId, token]);

    /**
     * Lấy chi tiết đơn hàng từ API
     */
    const fetchOrderDetail = async (authToken) => {
        try {
            const response = await axios.get(`${url}/api/order/detail/${orderId}`, {
                headers: { token: authToken }
            });
            
            if (response.data.success) {
                setOrder(response.data.data);
            } else {
                alert('Không tìm thấy đơn hàng');
                navigate('/myorders');
            }
        } catch (error) {
            console.error('Lỗi:', error);
            alert('Có lỗi xảy ra');
            navigate('/myorders');
        } finally {
            setLoading(false);
        }
    };

    // === XỬ LÝ SỰ KIỆN ===

    /**
     * Xác nhận đã nhận hàng
     * Chuyển trạng thái từ "Đã giao" -> "Hoàn thành"
     */
    const handleConfirmReceived = async () => {
        try {
            const authToken = token || localStorage.getItem("token");
            const response = await axios.post(`${url}/api/order/confirm-received`, {
                orderId: orderId
            }, { headers: { token: authToken } });
            
            if (response.data.success) {
                alert('Đã xác nhận nhận hàng thành công!');
                fetchOrderDetail(authToken);
            } else {
                alert(response.data.message);
            }
        } catch (error) {
            console.error('Lỗi:', error);
            alert('Có lỗi xảy ra');
        }
    };

    /**
     * Gửi đánh giá đơn hàng
     */
    const handleSubmitReview = async () => {
        try {
            const authToken = token || localStorage.getItem("token");
            const response = await axios.post(`${url}/api/review/create`, {
                orderId: orderId,
                foodId: order.items[0]?._id,
                ...reviewData
            }, { headers: { token: authToken } });
            
            if (response.data.success) {
                alert("Đánh giá thành công!");
                setShowReview(false);
                setReviewData({ rating: 5, comment: '', tags: [] });
                fetchOrderDetail(authToken);
            } else {
                alert(response.data.message);
            }
        } catch (error) {
            console.error("Lỗi:", error);
            alert("Có lỗi xảy ra");
        }
    };

    /**
     * Mua lại đơn hàng
     * Thêm tất cả món vào giỏ hàng và chuyển đến trang giỏ
     */
    const handleReorder = async () => {
        try {
            const authToken = token || localStorage.getItem("token");
            const response = await axios.post(`${url}/api/order/reorder`, {
                orderId: orderId
            }, { headers: { token: authToken } });
            
            if (response.data.success) {
                // Reload giỏ hàng để cập nhật state
                if (loadCartData) {
                    await loadCartData(authToken);
                }
                alert("Đã thêm vào giỏ hàng!");
                navigate('/cart');
            } else {
                alert(response.data.message);
            }
        } catch (error) {
            console.error("Lỗi:", error);
            alert("Có lỗi xảy ra");
        }
    };

    /**
     * Bật/tắt tag đánh giá
     */
    const toggleTag = (tag) => {
        if (reviewData.tags.includes(tag)) {
            setReviewData({ ...reviewData, tags: reviewData.tags.filter(t => t !== tag) });
        } else {
            setReviewData({ ...reviewData, tags: [...reviewData.tags, tag] });
        }
    };

    // === TIMELINE TRẠNG THÁI ===

    /**
     * Lấy các bước trạng thái để hiển thị timeline
     */
    const getStatusSteps = () => {
        // Nếu đơn bị hủy, chỉ hiện 2 bước
        if (order?.status === 'Đã hủy') {
            return [
                { key: 'Xác nhận đơn hàng', label: 'Đơn Hàng Đã Đặt', icon: '📋' },
                { key: 'Đã hủy', label: 'Đã Hủy', icon: '❌' }
            ];
        }

        // Timeline đầy đủ
        return [
            { key: 'Xác nhận đơn hàng', label: 'Đơn Hàng Đã Đặt', icon: '📋' },
            { key: 'Đã xác nhận', label: 'Đã Xác Nhận\nThông Tin Thanh Toán', icon: '💳' },
            { key: 'Chờ lấy đồ ăn', label: 'Chờ Lấy Đồ Ăn', icon: '🍽️' },
            { key: 'Đang giao', label: 'Đang Giao', icon: '🚚' },
            { key: 'Đã giao', label: 'Đã Giao', icon: '😊' }
        ];
    };

    /**
     * Lấy index của bước hiện tại trong timeline
     */
    const getCurrentStepIndex = () => {
        if (!order) return 0;
        
        const steps = getStatusSteps();
        const currentIndex = steps.findIndex(step => step.key === order.status);
        
        if (order.status === 'Đã giao') return 4;
        if (order.status === 'Đã hủy') return 1;
        
        return currentIndex >= 0 ? currentIndex : 0;
    };

    /**
     * Format ngày giờ theo định dạng Việt Nam
     */
    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleString('vi-VN', {
            day: '2-digit',
            month: '2-digit', 
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // === RENDER ===

    // Loading state
    if (loading) {
        return <div className="loading">Đang tải...</div>;
    }

    // Không tìm thấy đơn
    if (!order) {
        return <div className="error">Không tìm thấy đơn hàng</div>;
    }

    const steps = getStatusSteps();
    const currentStep = getCurrentStepIndex();

    return (
        <div className="order-detail">
            {/* Header với nút quay lại */}
            <div className="order-header">
                <button className="back-btn" onClick={() => navigate('/myorders')}>
                    ← TRỞ LẠI
                </button>
                <div className="order-status-badge">
                    {order.status === 'Đã hủy' ? 'ĐÃ HỦY' : order.status}
                </div>
            </div>

            {/* Timeline trạng thái đơn hàng */}
            <div className="order-timeline">
                <div className="timeline-container">
                    {steps.map((step, index) => (
                        <div key={step.key} className="timeline-step">
                            {/* Icon trạng thái */}
                            <div className={`timeline-icon ${index <= currentStep ? 'completed' : ''} ${index === currentStep ? 'current' : ''}`}>
                                <span className="icon">{step.icon}</span>
                            </div>
                            {/* Nội dung */}
                            <div className="timeline-content">
                                <div className="step-label">{step.label}</div>
                                {index <= currentStep && (
                                    <div className="step-time">{formatDate(order.date)}</div>
                                )}
                            </div>
                            {/* Đường nối */}
                            {index < steps.length - 1 && (
                                <div className={`timeline-line ${index < currentStep ? 'completed' : ''}`}></div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Thông tin đơn hàng */}
            <div className="order-info-section">
                <h3>Thông tin đơn hàng</h3>
                <div className="order-code">
                    <strong>Mã đơn hàng: {order.orderCode || `#${order._id?.slice(-6).toUpperCase()}`}</strong>
                </div>
                <div className="order-date">Đặt hàng lúc: {formatDate(order.date)}</div>
            </div>

            {/* Danh sách sản phẩm */}
            <div className="order-items-section">
                <h3>Sản phẩm đã đặt</h3>
                {order.items.map((item, index) => (
                    <div key={index} className="order-item">
                        <img src={`${url}/images/${item.image}`} alt={item.name} />
                        <div className="item-info">
                            <h4>{item.name}</h4>
                            <p>Số lượng: {item.quantity}</p>
                            <p className="item-price">{item.price}.000 VND</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Địa chỉ giao hàng */}
            <div className="delivery-info">
                <h3>Thông tin giao hàng</h3>
                <div className="address-info">
                    <p><strong>{order.address.firstName} {order.address.lastName}</strong></p>
                    <p>{order.address.phone}</p>
                    <p>{order.address.street}</p>
                    <p>{order.address.city}, {order.address.state}</p>
                    <p>{order.address.country} {order.address.zipcode}</p>
                </div>
            </div>

            {/* Thông tin thanh toán */}
            <div className="payment-info">
                <h3>Thông tin thanh toán</h3>
                <div className="payment-details">
                    <div className="payment-row">
                        <span>Tạm tính:</span>
                        <span>{(order.amount - 20)}.000 VND</span>
                    </div>
                    <div className="payment-row">
                        <span>Phí giao hàng:</span>
                        <span>20.000 VND</span>
                    </div>
                    <div className="payment-row total">
                        <span><strong>Tổng cộng:</strong></span>
                        <span><strong>{order.amount}.000 VND</strong></span>
                    </div>
                    <div className="payment-status">
                        Trạng thái: <span className={order.payment ? 'paid' : 'unpaid'}>
                            {order.payment ? 'Đã thanh toán' : 'Chưa thanh toán'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Các nút hành động */}
            <div className="action-section">
                {/* Xác nhận nhận hàng - chỉ hiện khi "Đã giao" */}
                {order.status === 'Đã giao' && (
                    <button className="confirm-btn" onClick={handleConfirmReceived}>
                        Xác nhận đã nhận hàng
                    </button>
                )}
                
                {/* Đánh giá - hiện khi đã giao/hoàn thành và chưa đánh giá */}
                {(order.status === 'Đã giao' || order.status === 'Hoàn thành') && !order.isReviewed && (
                    <button className="review-btn" onClick={() => setShowReview(true)}>
                        Viết đánh giá
                    </button>
                )}
                
                {/* Mua lại - hiện khi đã giao/hoàn thành */}
                {(order.status === 'Đã giao' || order.status === 'Hoàn thành') && (
                    <button className="reorder-btn" onClick={handleReorder}>
                        Mua lại
                    </button>
                )}
                
                {/* Badge đã đánh giá */}
                {order.isReviewed && (
                    <span className="reviewed-badge">✓ Đã đánh giá</span>
                )}
            </div>

            {/* Modal đánh giá */}
            {showReview && (
                <div className="review-modal">
                    <div className="modal-content">
                        <h3>Đánh giá đơn hàng</h3>
                        
                        {/* Chọn số sao */}
                        <div className="rating-stars">
                            {[1,2,3,4,5].map(star => (
                                <span 
                                    key={star} 
                                    className={star <= reviewData.rating ? 'star active' : 'star'}
                                    onClick={() => setReviewData({...reviewData, rating: star})}
                                >★</span>
                            ))}
                        </div>
                        
                        {/* Chọn tags */}
                        <div className="review-tags">
                            {reviewTags.map(tag => (
                                <span 
                                    key={tag}
                                    className={reviewData.tags.includes(tag) ? 'tag active' : 'tag'}
                                    onClick={() => toggleTag(tag)}
                                >{tag}</span>
                            ))}
                        </div>
                        
                        {/* Nhập nhận xét */}
                        <textarea 
                            placeholder="Nhận xét của bạn..."
                            value={reviewData.comment}
                            onChange={(e) => setReviewData({...reviewData, comment: e.target.value})}
                        />
                        
                        {/* Nút gửi/hủy */}
                        <div className="review-actions">
                            <button onClick={handleSubmitReview}>Gửi đánh giá</button>
                            <button className="btn-cancel" onClick={() => setShowReview(false)}>Hủy</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrderDetail;
