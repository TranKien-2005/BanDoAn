/**
 * REPORTS - Trang báo cáo doanh thu
 * Hiển thị: thống kê theo tháng, chi tiết hóa đơn, phân trang
 * Chức năng: lọc theo thời gian, tính tổng doanh thu
 */

import { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import './Reports.css';

const Reports = ({ url }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Filter
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    
    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            const response = await axios.get(`${url}/api/order/list`);
            if (response.data.success) {
                setOrders(response.data.data);
            }
        } catch (error) {
            toast.error("Lỗi khi tải dữ liệu");
        } finally {
            setLoading(false);
        }
    };

    // Lọc đơn theo tháng/năm
    const getFilteredOrders = () => {
        return orders.filter(order => {
            const date = new Date(order.date || order.createdAt);
            return date.getMonth() + 1 === selectedMonth && date.getFullYear() === selectedYear;
        });
    };

    // Tính toán
    const calculateStats = () => {
        const filtered = getFilteredOrders();
        
        const delivered = filtered.filter(o => {
            const s = (o.status || '').toLowerCase();
            return s.includes('đã giao') || s.includes('delivered');
        });
        
        const pending = filtered.filter(o => {
            const s = (o.status || '').toLowerCase();
            return !s.includes('đã giao') && !s.includes('delivered');
        });

        const deliveredRevenue = delivered.reduce((sum, o) => sum + (o.amount || 0), 0);
        const pendingRevenue = pending.reduce((sum, o) => sum + (o.amount || 0), 0);

        return { delivered, pending, deliveredRevenue, pendingRevenue, all: filtered };
    };

    const stats = calculateStats();
    const formatCurrency = (amount) => (amount * 1000).toLocaleString('vi-VN') + ' VNĐ';

    // Tạo options cho dropdown
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

    // Pagination logic
    const totalPages = Math.ceil(stats.all.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentOrders = stats.all.slice(startIndex, endIndex);

    // Reset to page 1 when filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedMonth, selectedYear]);

    return (
        <div className='reports-page'>
            <h2>📊 Báo Cáo Doanh Thu</h2>
            <p className="subtitle">Chi tiết doanh thu theo tháng</p>

            {/* Filter Bar */}
            <div className="filter-bar">
                <div className="filter-group">
                    <label>Tháng</label>
                    <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))}>
                        {months.map(m => (
                            <option key={m} value={m}>Tháng {m}</option>
                        ))}
                    </select>
                </div>
                <div className="filter-group">
                    <label>Năm</label>
                    <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))}>
                        {years.map(y => (
                            <option key={y} value={y}>{y}</option>
                        ))}
                    </select>
                </div>
                <button className="btn-search" onClick={() => {}}>
                    🔍 Xem Báo Cáo
                </button>
            </div>

            {loading ? (
                <p>Đang tải...</p>
            ) : (
                <>
                    {/* Summary Cards */}
                    <div className="summary-cards">
                        <div className="summary-card delivered">
                            <span className="card-label">Đã Thanh Toán</span>
                            <span className="card-value">{formatCurrency(stats.deliveredRevenue)}</span>
                            <span className="card-count">{stats.delivered.length} đơn hàng</span>
                        </div>
                        <div className="summary-card pending">
                            <span className="card-label">Chưa Thanh Toán</span>
                            <span className="card-value">{formatCurrency(stats.pendingRevenue)}</span>
                            <span className="card-count">{stats.pending.length} đơn hàng</span>
                        </div>
                    </div>

                    {/* Orders Table */}
                    <div className="orders-section">
                        <h3>📋 Chi Tiết Hóa Đơn Tháng {selectedMonth}/{selectedYear}</h3>
                        <table className="orders-table">
                            <thead>
                                <tr>
                                    <th>Mã HĐ</th>
                                    <th>Khách hàng</th>
                                    <th>Sản phẩm</th>
                                    <th>Ngày</th>
                                    <th>Tổng Tiền</th>
                                    <th>Trạng Thái</th>
                                </tr>
                            </thead>
                            <tbody>
                                {currentOrders.length > 0 ? (
                                    currentOrders.map((order, index) => (
                                        <tr key={order._id || index}>
                                            <td>#{order._id?.slice(-6) || (startIndex + index + 1)}</td>
                                            <td>{order.address?.firstName} {order.address?.lastName}</td>
                                            <td>{order.items?.map(i => i.name).join(', ').slice(0, 30)}...</td>
                                            <td>{new Date(order.date || order.createdAt).toLocaleDateString('vi-VN')}</td>
                                            <td>{formatCurrency(order.amount)}</td>
                                            <td>
                                                <span className={`status-badge ${
                                                    (order.status || '').toLowerCase().includes('đã giao') ? 'delivered' :
                                                    (order.status || '').toLowerCase().includes('đang giao') ? 'shipping' : 'processing'
                                                }`}>
                                                    {order.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="no-data">Không có đơn hàng trong tháng này</td>
                                    </tr>
                                )}
                            </tbody>
                            {stats.all.length > 0 && (
                                <tfoot>
                                    <tr>
                                        <td colSpan="4" className="total-label">TỔNG CỘNG</td>
                                        <td colSpan="2" className="total-value">
                                            {formatCurrency(stats.all.reduce((sum, o) => sum + (o.amount || 0), 0))}
                                        </td>
                                    </tr>
                                </tfoot>
                            )}
                        </table>

                        {/* Pagination */}
                        {stats.all.length > itemsPerPage && (
                            <div className="pagination">
                                <button 
                                    className="pagination-btn"
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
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
                                    className="pagination-btn"
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                    disabled={currentPage === totalPages}
                                >
                                    Sau »
                                </button>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

export default Reports;
