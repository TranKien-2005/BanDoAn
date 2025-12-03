import { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import './Vouchers.css';

const Vouchers = ({ url }) => {
    const [vouchers, setVouchers] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        code: '',
        description: '',
        type: 'percent',
        value: 0,
        minOrder: 0,
        maxDiscount: '',
        usageLimit: 0,
        endDate: ''
    });

    useEffect(() => {
        fetchVouchers();
    }, []);

    const fetchVouchers = async () => {
        try {
            const response = await axios.get(`${url}/api/voucher/list`);
            if (response.data.success) {
                setVouchers(response.data.data);
            }
        } catch (error) {
            toast.error("Lỗi tải voucher");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await axios.post(`${url}/api/voucher/create`, formData);
            if (response.data.success) {
                toast.success("Tạo voucher thành công");
                setShowForm(false);
                resetForm();
                fetchVouchers();
            } else {
                toast.error(response.data.message);
            }
        } catch (error) {
            toast.error("Lỗi tạo voucher");
        }
    };

    const deleteVoucher = async (id) => {
        if (!confirm("Xác nhận xóa voucher?")) return;
        try {
            const response = await axios.delete(`${url}/api/voucher/delete/${id}`);
            if (response.data.success) {
                toast.success("Đã xóa voucher");
                fetchVouchers();
            }
        } catch (error) {
            toast.error("Lỗi xóa voucher");
        }
    };

    const resetForm = () => {
        setFormData({
            code: '',
            description: '',
            type: 'percent',
            value: 0,
            minOrder: 0,
            maxDiscount: '',
            usageLimit: 0,
            endDate: ''
        });
    };

    return (
        <div className='vouchers-page'>
            <div className="page-header">
                <h2>🎁 Quản Lý Mã Giảm Giá</h2>
                <button onClick={() => setShowForm(!showForm)}>
                    {showForm ? '✕ Đóng' : '+ Tạo Voucher'}
                </button>
            </div>

            {showForm && (
                <form className="voucher-form" onSubmit={handleSubmit}>
                    <div className="form-row">
                        <div className="form-group">
                            <label>Mã voucher *</label>
                            <input
                                type="text"
                                value={formData.code}
                                onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})}
                                placeholder="VD: FOOD10"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Loại giảm giá *</label>
                            <select value={formData.type} onChange={(e) => setFormData({...formData, type: e.target.value})}>
                                <option value="percent">Phần trăm (%)</option>
                                <option value="fixed">Số tiền cố định</option>
                                <option value="freeship">Miễn phí ship</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Mô tả *</label>
                        <input
                            type="text"
                            value={formData.description}
                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                            placeholder="VD: Giảm 10% đơn từ 100k"
                            required
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Giá trị {formData.type === 'percent' ? '(%)' : '(k)'} *</label>
                            <input
                                type="number"
                                value={formData.value}
                                onChange={(e) => setFormData({...formData, value: Number(e.target.value)})}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Đơn tối thiểu (k)</label>
                            <input
                                type="number"
                                value={formData.minOrder}
                                onChange={(e) => setFormData({...formData, minOrder: Number(e.target.value)})}
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Giảm tối đa (k) - cho %</label>
                            <input
                                type="number"
                                value={formData.maxDiscount}
                                onChange={(e) => setFormData({...formData, maxDiscount: e.target.value})}
                            />
                        </div>
                        <div className="form-group">
                            <label>Số lượt dùng (0=vô hạn)</label>
                            <input
                                type="number"
                                value={formData.usageLimit}
                                onChange={(e) => setFormData({...formData, usageLimit: Number(e.target.value)})}
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Ngày hết hạn</label>
                        <input
                            type="date"
                            value={formData.endDate}
                            onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                        />
                    </div>

                    <div className="form-actions">
                        <button type="submit">Tạo Voucher</button>
                        <button type="button" onClick={() => setShowForm(false)}>Hủy</button>
                    </div>
                </form>
            )}

            <div className="vouchers-list">
                <h3>Danh sách voucher ({vouchers.length})</h3>
                <div className="vouchers-grid">
                    {vouchers.map(voucher => (
                        <div key={voucher._id} className="voucher-card">
                            <div className="voucher-header">
                                <span className="voucher-code">{voucher.code}</span>
                                <span className={`status ${voucher.isActive ? 'active' : 'inactive'}`}>
                                    {voucher.isActive ? '✓ Active' : '✕ Inactive'}
                                </span>
                            </div>
                            <p className="voucher-desc">{voucher.description}</p>
                            <div className="voucher-info">
                                <div className="info-row">
                                    <span>Loại:</span>
                                    <span>{voucher.type === 'percent' ? `${voucher.value}%` : voucher.type === 'fixed' ? `${voucher.value}k` : 'Free ship'}</span>
                                </div>
                                <div className="info-row">
                                    <span>Đơn tối thiểu:</span>
                                    <span>{voucher.minOrder}k</span>
                                </div>
                                <div className="info-row">
                                    <span>Đã dùng:</span>
                                    <span>{voucher.usedCount}/{voucher.usageLimit || '∞'}</span>
                                </div>
                                {voucher.endDate && (
                                    <div className="info-row">
                                        <span>Hết hạn:</span>
                                        <span>{new Date(voucher.endDate).toLocaleDateString('vi-VN')}</span>
                                    </div>
                                )}
                            </div>
                            <button className="btn-delete" onClick={() => deleteVoucher(voucher._id)}>
                                🗑️ Xóa
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Vouchers;
