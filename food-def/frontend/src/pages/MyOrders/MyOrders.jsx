/**
 * MY ORDERS - Trang đơn hàng của tôi
 * Hiển thị: danh sách đơn hàng, trạng thái, phân trang
 * Chức năng: xem chi tiết, theo dõi, đánh giá, hủy đơn
 */

import './MyOrders.css';
import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { assets } from '../../assets/assets';

const MyOrders = () => {
    // === HOOKS & STATE ===
    const { url, token } = useContext(StoreContext);
    const navigate = useNavigate();
    
    const [data, setData] = useState([]);                    // Danh sách đơn hàng
    const [loading, setLoading] = useState(false);           // Trạng thái loading
    const [showReview, setShowReview] = useState(null);      // ID đơn đang đánh giá
    const [reviewData, setReviewData] = useState({           // Dữ liệu đánh giá
        rating: 5,
        comment: '',
        tags: []
    });
    const [showCancelModal, setShowCancelModal] = useState(null); // ID đơn đang hủy
    const [cancelReason, setCancelReason] = useState('');    // Lý do hủy đơn
    
    // === PHÂN TRANG ===
    const [currentPage, setCurrentPage] = useState(1);
    const ordersPerPage = 5;
    
    // Tags đánh giá có sẵn
    const reviewTags = ["Ngon", "Nóng hổi", "Đúng món", "Giao nhanh", "Đóng gói đẹp", "Phần lớn", "Giá hợp lý"];

    // === LOAD DỮ LIỆU ===
    useEffect(() => {
        const fetchOrders = async () => {
            if (!token) return;
            
            try {
                setLoading(true);
                const response = await axios.post(url + "/api/order/userorders", {}, { headers: { token } });
                
                // Sắp xếp đơn hàng theo độ ưu tiên
                const orders = response.data.data || [];
                const sortedOrders = [...orders].sort((a, b) => {
                    // Ưu tiên 1: Trạng thái (đang xử lý lên trước)
                    const statusPriorityA = getStatusPriority(a.status);
                    const statusPriorityB = getStatusPriority(b.status);
                    
                    if (statusPriorityA !== statusPriorityB) {
                        return statusPriorityA - statusPriorityB;
                    }
                    
                    // Ưu tiên 2: Đơn vừa thanh toán (trong 10 phút)
                    const timeA = new Date(a.date).getTime();
                    const timeB = new Date(b.date).getTime();
                    const now = Date.now();
                    const recentThreshold = 10 * 60 * 1000; // 10 phút
                    
                    const isRecentA = a.payment && (now - timeA) < recentThreshold;
                    const isRecentB = b.payment && (now - timeB) < recentThreshold;
                    
                    if (isRecentA && !isRecentB) return -1;
                    if (!isRecentA && isRecentB) return 1;
                    
                    // Ưu tiên 3: Mới nhất lên trước
                    return timeB - timeA;
                });
                
                setData(sortedOrders);
            } catch (error) {
                console.error("Lỗi khi tải đơn hàng:", error);
                setData([]);
            } finally {
                setLoading(false);
            }
        };
        
        fetchOrders();
    }, [token, url]);

    /**
     * Xác định độ ưu tiên của trạng thái
     * Số nhỏ hơn = ưu tiên cao hơn
     */
    const getStatusPriority = (status) => {
        const s = (status || '').toLowerCase();
        if (s.includes('xác nhận đơn hàng')) return 1;
        if (s.includes('đã xác nhận')) return 2;
        if (s.includes('chờ lấy đồ ăn')) return 3;
        if (s.includes('đang giao')) return 4;
        if (s.includes('đã giao')) return 5;
        if (s.includes('hủy')) return 6;
        return 1;
    };

    /**
     * Theo dõi đơn hàng - reload danh sách
     */
    const handleTrackOrder = async () => {
        if (!token) return;
        
        try {
            setLoading(true);
            const response = await axios.post(url + "/api/order/userorders", {}, { headers: { token } });
            const orders = response.data.data || [];
            const sortedOrders = [...orders].sort((a, b) => {
                const statusPriorityA = getStatusPriority(a.status);
                const statusPriorityB = getStatusPriority(b.status);
                if (statusPriorityA !== statusPriorityB) {
                    return statusPriorityA - statusPriorityB;
                }
                return new Date(b.date).getTime() - new Date(a.date).getTime();
            });
            setData(sortedOrders);
        } catch (error) {
            console.error("Lỗi khi tải đơn hàng:", error);
        } finally {
            setLoading(false);
        }
    };
    
    // === PHÂN TRANG ===
    const totalPages = Math.ceil(data.length / ordersPerPage);
    const startIndex = (currentPage - 1) * ordersPerPage;
    const endIndex = startIndex + ordersPerPage;
    const currentOrders = data.slice(startIndex, endIndex);

    /**
     * Gửi đánh giá đơn hàng
     */
    const handleSubmitReview = async (orderId, foodId) => {
        try {
            const response = await axios.post(url + "/api/review/create", {
                orderId,
                foodId,
                ...reviewData
            }, { headers: { token } });
            
            if (response.data.success) {
                alert("Đánh giá thành công!");
                setShowReview(null);
                setReviewData({ rating: 5, comment: '', tags: [] });
            } else {
                alert(response.data.message);
            }
        } catch (error) {
            console.error("Lỗi:", error);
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

    /**
     * Hủy đơn hàng
     */
    const handleCancelOrder = async (orderId) => {
        if (!cancelReason.trim()) {
            alert('Vui lòng nhập lý do hủy đơn');
            return;
        }

        try {
            const response = await axios.post(url + "/api/order/cancel", {
                orderId,
                reason: cancelReason,
                cancelledBy: 'user'
            }, { headers: { token } });

            if (response.data.success) {
                alert('Đã hủy đơn hàng');
                setShowCancelModal(null);
                setCancelReason('');
                // Reload danh sách đơn hàng
                const ordersResponse = await axios.post(url + "/api/order/userorders", {}, { headers: { token } });
                setData(ordersResponse.data.data || []);
            } else {
                alert(response.data.message);
            }
        } catch (error) {
            alert('Lỗi hủy đơn hàng');
        }
    };

    return (
        <div className='my-orders'>
            <h2>Đơn Hàng Của Tôi ({data.length} đơn)</h2>
            
            <div className="container">
                {loading ? (
                    <p>Đang tải...</p>
                ) : data.length === 0 ? (
                    <p>Bạn chưa có đơn hàng nào</p>
                ) : (
                    currentOrders.map((order, index) => {
                        return (
                            <div key={order._id || index} className='my-orders-order'>
                                {/* Icon đơn hàng */}
                                <img src={assets.parcel_icon} alt="" />
                                
                                {/* Thông tin đơn hàng */}
                                <div className="order-info">
                                    <p className="order-code">
                                        <strong>Mã đơn: {order.orderCode || `#${order._id?.slice(-6).toUpperCase()}`}</strong>
                                    </p>
                                    {/* Danh sách món */}
                                    <p className="order-items">
                                        {order.items.map((item, idx) => {
                                            const itemCode = item.foodCode ? `[${item.foodCode}] ` : '';
                                            if (idx === order.items.length - 1) {
                                                return itemCode + item.name + " x " + item.quantity;
                                            } else {
                                                return itemCode + item.name + " x " + item.quantity + ", ";
                                            }
                                        })}
                                    </p>
                                    <p className="order-date">
                                        {new Date(order.date).toLocaleDateString('vi-VN')}
                                    </p>
                                </div>
                                
                                {/* Tổng tiền */}
                                <p>{order.amount}.000 VND</p>
                                <p>Số món: {order.items.length}</p>

                                {/* Trạng thái */}
                                <p>
                                    <span>&#x25cf;</span>
                                    <b style={{ color: order.isCancelled ? '#e53935' : 'inherit' }}>
                                        {order.isCancelled ? '❌ Đã hủy' : order.status}
                                    </b>
                                </p>
                                
                                {/* Các nút hành động */}
                                <div className="order-actions">
                                    {/* Xem chi tiết */}
                                    <button onClick={() => navigate(`/order-detail/${order._id}`)}>
                                        Chi tiết
                                    </button>
                                    
                                    {/* Theo dõi */}
                                    <button onClick={handleTrackOrder} disabled={loading}>
                                        {loading ? "Đang tải..." : "Theo Dõi"}
                                    </button>
                                    
                                    {/* Đánh giá (chỉ hiện khi hoàn thành) */}
                                    {order.status === "Hoàn thành" && !order.isCancelled && (
                                        <button className="btn-review" onClick={() => setShowReview(order._id)}>
                                            Đánh giá
                                        </button>
                                    )}
                                    
                                    {/* Hủy đơn (chỉ hiện khi chưa giao) */}
                                    {!order.isCancelled && order.status !== "Hoàn thành" && order.status !== "Đang giao" && order.status !== "Đã giao" && (
                                        <button className="btn-cancel" onClick={() => setShowCancelModal(order._id)}>
                                            Hủy đơn
                                        </button>
                                    )}
                                </div>

                                {/* Modal hủy đơn */}
                                {showCancelModal === order._id && (
                                    <div className="cancel-modal">
                                        <h4>Lý do hủy đơn hàng</h4>
                                        <select value={cancelReason} onChange={(e) => setCancelReason(e.target.value)}>
                                            <option value="">-- Chọn lý do --</option>
                                            <option value="Đổi ý không muốn mua nữa">Đổi ý không muốn mua nữa</option>
                                            <option value="Tìm được giá rẻ hơn">Tìm được giá rẻ hơn</option>
                                            <option value="Đặt nhầm món">Đặt nhầm món</option>
                                            <option value="Thời gian giao hàng quá lâu">Thời gian giao hàng quá lâu</option>
                                            <option value="Khác">Khác</option>
                                        </select>
                                        {cancelReason === 'Khác' && (
                                            <textarea 
                                                placeholder="Nhập lý do..."
                                                onChange={(e) => setCancelReason(e.target.value)}
                                            />
                                        )}
                                        <div className="cancel-actions">
                                            <button onClick={() => handleCancelOrder(order._id)}>Xác nhận hủy</button>
                                            <button onClick={() => { setShowCancelModal(null); setCancelReason(''); }}>Đóng</button>
                                        </div>
                                    </div>
                                )}

                                {/* Modal đánh giá */}
                                {showReview === order._id && (
                                    <div className="review-form">
                                        <h4>Đánh giá đơn hàng</h4>
                                        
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
                                            <button onClick={() => handleSubmitReview(order._id, order.items[0]?._id)}>Gửi đánh giá</button>
                                            <button className="btn-cancel" onClick={() => setShowReview(null)}>Hủy</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
            
            {/* Phân trang */}
            {totalPages > 1 && (
                <div className="pagination">
                    <button 
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        className="pagination-btn"
                    >
                        « Trước
                    </button>
                    
                    {[...Array(totalPages)].map((_, index) => (
                        <button
                            key={index + 1}
                            onClick={() => setCurrentPage(index + 1)}
                            className={`pagination-btn ${currentPage === index + 1 ? 'active' : ''}`}
                        >
                            {index + 1}
                        </button>
                    ))}

                    <button 
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        className="pagination-btn"
                    >
                        Sau »
                    </button>
                </div>
            )}
        </div>
    );
};

export default MyOrders;