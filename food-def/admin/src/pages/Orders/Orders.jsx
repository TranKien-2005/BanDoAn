/**
 * ORDERS ADMIN - Trang quản lý đơn hàng
 * Hiển thị: danh sách đơn hàng, trạng thái, phân trang
 * Chức năng: cập nhật trạng thái, xem chi tiết, tìm kiếm
 */

import React, { useState, useEffect } from 'react';
import './Orders.css';
import axios from 'axios';
import { toast } from 'react-toastify';
import { assets } from '../../assets/assets';

const Orders = ({ url }) => {
    const [orders, setOrders] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [ordersPerPage] = useState(5); // Số đơn hàng mỗi trang
    const [prevNewOrderCount, setPrevNewOrderCount] = useState(0); // Số đơn "Đang xử lý" trước đó
    const [newOrderCount, setNewOrderCount] = useState(0); // Số đơn "Đang xử lý" hiện tại
    const [searchCode, setSearchCode] = useState('');
    const [searchResult, setSearchResult] = useState(null);

    const fetchAllOrders = async (isInitial = false) => {
        try {
            const response = await axios.get(url+"/api/order/list");
            if (response.data.success) {
                // Sắp xếp theo trạng thái mới
                // Trong cùng trạng thái, đơn mới nhất lên trước
                const getStatusPriority = (status) => {
                    const s = (status || '').toLowerCase();
                    // Xác nhận đơn hàng (ưu tiên cao nhất)
                    if (s.includes('xác nhận đơn hàng')) return 1;
                    // Đã xác nhận
                    if (s.includes('đã xác nhận')) return 2;
                    // Chờ lấy đồ ăn
                    if (s.includes('chờ lấy đồ ăn')) return 3;
                    // Đang giao
                    if (s.includes('đang giao')) return 4;
                    // Đã giao
                    if (s.includes('đã giao')) return 5;
                    // Đã hủy (ưu tiên thấp nhất)
                    if (s.includes('hủy')) return 6;
                    return 1; // Mặc định
                };
                
                const sortedOrders = [...response.data.data].sort((a, b) => {
                    // Ưu tiên 1: So sánh theo trạng thái
                    const priorityA = getStatusPriority(a.status);
                    const priorityB = getStatusPriority(b.status);
                    
                    if (priorityA !== priorityB) {
                        return priorityA - priorityB;
                    }
                    
                    // Ưu tiên 2: Trong cùng trạng thái, đơn vừa thanh toán lên trước
                    // (payment = true và thời gian gần nhất)
                    const timeA = new Date(a.date || a.createdAt).getTime();
                    const timeB = new Date(b.date || b.createdAt).getTime();
                    const now = Date.now();
                    const recentThreshold = 5 * 60 * 1000; // 5 phút
                    
                    const isRecentA = a.payment && (now - timeA) < recentThreshold;
                    const isRecentB = b.payment && (now - timeB) < recentThreshold;
                    
                    if (isRecentA && !isRecentB) return -1;
                    if (!isRecentA && isRecentB) return 1;
                    
                    // Ưu tiên 3: Sắp xếp theo thời gian (mới nhất trước)
                    return timeB - timeA;
                });
                
                // Đếm số đơn hàng "Đang xử lý" (đơn mới cần xử lý)
                const pendingOrders = sortedOrders.filter(order => {
                    const s = (order.status || '').toLowerCase();
                    return s.includes('xử lý') || s.includes('processing') || s.includes('food processing');
                });
                const currentNewCount = pendingOrders.length;
                
                // Thông báo khi có đơn hàng MỚI (đang xử lý) tăng lên
                if (!isInitial && currentNewCount > prevNewOrderCount && prevNewOrderCount >= 0) {
                    const addedOrders = currentNewCount - prevNewOrderCount;
                    toast.info(`🔔 Có ${addedOrders} đơn hàng mới cần xử lý!`, {
                        position: "top-right",
                        autoClose: 5000,
                    });
                }
                
                setPrevNewOrderCount(currentNewCount);
                setNewOrderCount(currentNewCount);
                setOrders(sortedOrders);
            } else {
                toast.error("Lỗi khi tải đơn hàng");
            }
        } catch (error) {
            toast.error("Không thể kết nối đến server");
        }
    };

    const statusHandler = async (event, orderId) => {
        const newStatus = event.target.value;
        try {
            const response = await axios.post(`${url}/api/order/status`, {
                orderId,
                status: newStatus
            });
            
            if (response.data.success) {
                await fetchAllOrders(); 
                toast.success("Cập nhật trạng thái thành công");
            } else {
                toast.error("Lỗi cập nhật trạng thái");
            }
        } catch (error) {
             toast.error("Không thể cập nhật trạng thái");
        }
    };

    useEffect(() => {
        fetchAllOrders(true); // Initial load
    }, []);

    // Tìm kiếm đơn hàng theo mã
    const handleSearch = async () => {
        if (!searchCode.trim()) {
            setSearchResult(null);
            return;
        }
        try {
            const response = await axios.get(`${url}/api/order/find/${searchCode.trim()}`);
            if (response.data.success) {
                setSearchResult(response.data.data);
            } else {
                toast.error("Không tìm thấy đơn hàng");
                setSearchResult(null);
            }
        } catch (error) {
            toast.error("Lỗi tìm kiếm");
        }
    };

    const clearSearch = () => {
        setSearchCode('');
        setSearchResult(null);
    };

    // Tính toán phân trang
    const indexOfLastOrder = currentPage * ordersPerPage;
    const indexOfFirstOrder = indexOfLastOrder - ordersPerPage;
    const currentOrders = orders.slice(indexOfFirstOrder, indexOfLastOrder);
    const totalPages = Math.ceil(orders.length / ordersPerPage);

    const paginate = (pageNumber) => setCurrentPage(pageNumber);
    const goToPrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));
    const goToNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));

    return (
        <div className='order-add'> 
            <h3>Danh sách đơn hàng ({orders.length} đơn) {newOrderCount > 0 && <span className="new-order-badge">🔔 {newOrderCount} đơn mới</span>}</h3>
            
            {/* Tìm kiếm đơn hàng */}
            <div className="order-search">
                <input
                    type="text"
                    placeholder="Nhập mã đơn hàng (VD: DH2412020001)"
                    value={searchCode}
                    onChange={(e) => setSearchCode(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
                <button onClick={handleSearch}>🔍 Tìm</button>
                {searchResult && <button onClick={clearSearch} className="btn-clear">✕ Xóa</button>}
            </div>

            {/* Kết quả tìm kiếm */}
            {searchResult && (
                <div className="search-result">
                    <h4>Kết quả tìm kiếm:</h4>
                    <div className="order-item highlight">
                        <img src={assets.parcel_icon} alt="Icon gói hàng" />
                        <div>
                            <p className="order-code"><strong>Mã: {searchResult.orderCode || `#${searchResult._id?.slice(-6).toUpperCase()}`}</strong></p>
                            <p className="order-item-food">
                                {searchResult.items.map((item, idx) => 
                                    `${item.foodCode ? `[${item.foodCode}] ` : ''}${item.name} x ${item.quantity}${idx < searchResult.items.length - 1 ? ', ' : ''}`
                                )}
                            </p>
                            <p className="order-item-name">{searchResult.address.firstName + " " + searchResult.address.lastName}</p>
                            <p className="order-item-phone">{searchResult.address.phone}</p>
                        </div>
                        <p>{searchResult.amount.toFixed(3)} VND</p>
                        <select 
                            onChange={(event) => statusHandler(event, searchResult._id)} 
                            value={searchResult.status}
                        >
                            <option value="Xác nhận đơn hàng">Xác nhận đơn hàng</option>
                            <option value="Đã xác nhận">Đã xác nhận</option>
                            <option value="Chờ lấy đồ ăn">Chờ lấy đồ ăn</option>
                            <option value="Đang giao">Đang giao</option>
                            <option value="Đã giao">Đã giao</option>
                            <option value="Hoàn thành">Hoàn thành</option>
                        </select>
                    </div>
                </div>
            )}

            <div className="order-list">
                {currentOrders.map((order, index) => (
                    <div key={index} className={`order-item ${order.isCancelled ? 'cancelled-order' : ''}`}>
                        <img src={assets.parcel_icon} alt="Icon gói hàng" />
                        <div>
                            <p className="order-code">
                                <strong>Mã: {order.orderCode || `#${order._id?.slice(-6).toUpperCase()}`}</strong>
                                {order.isCancelled && <span className="cancelled-badge">❌ ĐÃ HỦY</span>}
                            </p>
                            <p className="order-item-food">
                                {order.items.map((item, itemIndex) => {
                                    const code = item.foodCode ? `[${item.foodCode}] ` : '';
                                    if (itemIndex === order.items.length - 1) {
                                        return code + item.name + " x " + item.quantity;
                                    } else {
                                        return code + item.name + " x " + item.quantity + ", ";
                                    }
                                })}
                            </p>
                            <p className="order-item-name">
                                {order.address.firstName + " " + order.address.lastName}
                            </p>
                            <div className="order-item-address">
                                <p>{order.address.street + ", "}</p>
                                <p>{order.address.city + ", " + order.address.state + ", " + order.address.country + ", " + order.address.zipcode}</p>
                            </div>
                            <p className="order-item-phone">{order.address.phone}</p>
                            {order.isCancelled && order.cancelReason && (
                                <div className="cancel-info">
                                    <p className="cancel-reason">
                                        <strong>Lý do hủy:</strong> {order.cancelReason}
                                    </p>
                                    <p className="cancel-meta">
                                        Hủy bởi: {order.cancelledBy === 'user' ? 'Khách hàng' : 'Admin'} | 
                                        {order.cancelledAt && ` ${new Date(order.cancelledAt).toLocaleString('vi-VN')}`}
                                    </p>
                                </div>
                            )}
                        </div>
                        <p>Số mục: {order.items.length}</p>
                        <p>{order.amount.toFixed(3)} VND</p> 
                        <select 
                            onChange={(event) => statusHandler(event, order._id)} 
                            value={order.status}
                            disabled={order.isCancelled}
                        >
                            <option value="Xác nhận đơn hàng">Xác nhận đơn hàng</option>
                            <option value="Đã xác nhận">Đã xác nhận</option>
                            <option value="Chờ lấy đồ ăn">Chờ lấy đồ ăn</option>
                            <option value="Đang giao">Đang giao</option>
                            <option value="Đã giao">Đã giao</option>
                            <option value="Hoàn thành">Hoàn thành</option>
                            {order.isCancelled && <option value="Đã hủy">Đã hủy</option>}
                        </select>
                    </div>
                ))}
            </div>
            
            {/* Phân trang */}
            {totalPages > 1 && (
                <div className="pagination">
                    <button 
                        onClick={goToPrevPage} 
                        disabled={currentPage === 1}
                        className="pagination-btn"
                    >
                        &laquo; Trước
                    </button>
                    
                    {[...Array(totalPages)].map((_, index) => (
                        <button
                            key={index + 1}
                            onClick={() => paginate(index + 1)}
                            className={`pagination-btn ${currentPage === index + 1 ? 'active' : ''}`}
                        >
                            {index + 1}
                        </button>
                    ))}
                    
                    <button 
                        onClick={goToNextPage} 
                        disabled={currentPage === totalPages}
                        className="pagination-btn"
                    >
                        Sau &raquo;
                    </button>
                </div>
            )}
        </div>
    );
};

export default Orders;