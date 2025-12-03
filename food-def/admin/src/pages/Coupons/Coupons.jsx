import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import './Coupons.css'; 
const initialData = {
    code: "",
    discountType: "percentage",
    discountValue: "",
    minOrderAmount: "0",
    expiryDate: "",
};

const Coupons = ({ url }) => {
    const [formData, setFormData] = useState(initialData);
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchCoupons = async () => {
        setLoading(true); 
        try {
            const response = await axios.get(`${url}/api/coupon/list`);
            if (response.data.success) {
                setCoupons(response.data.data);
            } else {
                toast.error("Lỗi khi tải danh sách mã giảm giá.");
            }
        } catch (error) {
            console.error("Lỗi kết nối API Coupons:", error);
            toast.error("Không thể kết nối đến server.");
        } finally {
            setLoading(false);
        }
    };

    const onChangeHandler = (event) => {
        const { name, value } = event.target;
        setFormData({ ...formData, [name]: value });
    };

    const onSubmitHandler = async (event) => {
        event.preventDefault();
        setLoading(true); 
        
        try {
            const response = await axios.post(`${url}/api/coupon/add`, formData);

            if (response.data.success) {
                toast.success(response.data.message);
                setFormData(initialData); 
                await fetchCoupons(); 
            } else {
                toast.error(response.data.message);
            }
        } catch (error) {
            console.error("Lỗi khi thêm mã giảm giá:", error);
            toast.error("Lỗi server khi thêm mã giảm giá.");
        } finally {
            setLoading(false);
        }
    };

    const removeCoupon = async (couponId) => {
        if (!window.confirm("Bạn có chắc chắn muốn xóa mã giảm giá này không?")) return;
        
        try {
            const response = await axios.post(`${url}/api/coupon/remove`, { id: couponId });

            if (response.data.success) {
                toast.success(response.data.message);
                await fetchCoupons(); 
            } else {
                toast.error(response.data.message);
            }
        } catch (error) {
            console.error("Lỗi khi xóa mã giảm giá:", error);
            toast.error("Lỗi server khi xóa mã giảm giá.");
        }
    };
    
    useEffect(() => {
        fetchCoupons();
    }, []);

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('vi-VN');
    }

    return (
        <div className='coupon-management add flex-col'> 
            <h3>Quản lý Mã giảm giá</h3>
            <div className="add-coupon-form">
                <h4>Thêm Mã Giảm Giá Mới</h4>
                <form className="coupon-form-grid" onSubmit={onSubmitHandler}> 
                    <div className="flex-col">
                        <p>Mã Code</p>
                        <input
                            onChange={onChangeHandler}
                            value={formData.code}
                            type="text"
                            name="code"
                            placeholder="VD: TET2024"
                            required
                        />
                    </div>
                    <div className="flex-col">
                        <p>Loại Giảm Giá</p>
                        <select onChange={onChangeHandler} name="discountType" value={formData.discountType}>
                            <option value="percentage">Phần trăm (%)</option>
                            <option value="fixed">Cố định (VND)</option>
                        </select>
                    </div>
                    <div className="flex-col">
                        <p>Giá Trị Giảm Giá</p>
                        <input
                            onChange={onChangeHandler}
                            value={formData.discountValue}
                            type="number"
                            name="discountValue"
                            placeholder={formData.discountType === 'percentage' ? "VD: 15 (cho 15%)" : "VD: 20000"}
                            required
                        />
                    </div>
                    <div className="flex-col">
                        <p>Đơn tối thiểu</p>
                        <input
                            onChange={onChangeHandler}
                            value={formData.minOrderAmount}
                            type="number"
                            name="minOrderAmount"
                            placeholder="VD: 50000"
                            required
                        />
                    </div>
                    <div className="flex-col coupon-expiry-date"> 
                        <p>Ngày Hết Hạn</p>
                        <input
                            onChange={onChangeHandler}
                            value={formData.expiryDate}
                            type="date"
                            name="expiryDate"
                            required
                        />
                    </div>

                    <button type="submit" className="add-btn" disabled={loading}>
                        {loading ? "Đang xử lý..." : "THÊM MÃ GIẢM GIÁ"}
                    </button>
                </form>
            </div>

            <hr className="coupon-separator"/>
            <div className='coupon-list list flex-col'>
                <h4>Danh sách Mã Giảm giá Hiện có</h4>
                {loading && coupons.length === 0 ? (
                    <p className='loading-text'>Đang tải danh sách...</p>
                ) : (
                    <div className="list-table">
                        <div className="list-table-format coupon-list-title">
                            <b>Code</b>
                            <b>Loại</b>
                            <b>Giá Trị</b>
                            <b>Tối thiểu</b>
                            <b>Ngày Hết Hạn</b>
                            <b>Xóa</b>
                        </div>
                        
                        {coupons.map((coupon) => (
                            <div key={coupon._id} className="list-table-format coupon-list-item">
                                <p className='coupon-code'>{coupon.code}</p>
                                <p>{coupon.discountType === 'percentage' ? "Phần trăm" : "Cố định"}</p>
                                <p>{coupon.discountValue} {coupon.discountType === 'percentage' ? "%" : "VND"}</p>
                                <p>{coupon.minOrderAmount.toLocaleString('vi-VN')} VND</p>
                                <p>{formatDate(coupon.expiryDate)}</p>
                                <p className='coupon-remove-btn' onClick={() => removeCoupon(coupon._id)}>
                                    X
                                </p>
                            </div>
                        ))}
                    </div>
                )}
                {coupons.length === 0 && !loading && <p className='empty-message'>Chưa có mã giảm giá nào.</p>}
            </div>
        </div>
    );
};

export default Coupons;