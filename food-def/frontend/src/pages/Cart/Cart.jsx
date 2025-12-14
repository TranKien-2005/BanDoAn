/**
 * CART - Trang giỏ hàng
 * Hiển thị: danh sách món đã chọn, tính tổng tiền, áp dụng voucher
 * Chức năng: xóa món, áp dụng mã giảm giá, chuyển đến thanh toán
 */

import React, { useContext, useState, useEffect } from 'react';
import './Cart.css';
import { StoreContext } from '../../context/StoreContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Cart = () => {
    // === HOOKS & STATE ===
    const { cartItems, food_list, removeFromCart, getTotalCartAmount, url } = useContext(StoreContext);
    const navigate = useNavigate();
    
    const [promoCode, setPromoCode] = useState('');           // Mã giảm giá nhập vào
    const [appliedVoucher, setAppliedVoucher] = useState(null); // Voucher đã áp dụng
    const [promoError, setPromoError] = useState('');         // Lỗi khi áp dụng voucher
    const [availableVouchers, setAvailableVouchers] = useState([]); // Danh sách voucher có sẵn

    // === LOAD VOUCHERS ===
    useEffect(() => {
        // Lấy danh sách voucher đang hoạt động
        axios.get(`${url}/api/voucher/active`).then(res => {
            if (res.data.success) {
                setAvailableVouchers(res.data.data);
            }
        });
    }, [url]);

    // === TÍNH TOÁN GIÁ ===
    const subtotal = getTotalCartAmount();                    // Tổng tiền món ăn
    const baseDeliveryFee = subtotal === 0 ? 0 : 20;         // Phí ship cơ bản: 20k

    /**
     * Tính số tiền được giảm
     */
    const calculateDiscount = () => {
        if (!appliedVoucher) return 0;
        
        if (appliedVoucher.type === 'percent') {
            // Giảm theo %
            return Math.floor(subtotal * appliedVoucher.value / 100);
        } else if (appliedVoucher.type === 'fixed') {
            // Giảm số tiền cố định
            return appliedVoucher.value;
        }
        return 0;
    };

    const discount = calculateDiscount();                     // Số tiền giảm
    const deliveryFee = appliedVoucher?.type === 'freeship' ? 0 : baseDeliveryFee; // Phí ship (miễn phí nếu có voucher freeship)
    const totalAmount = subtotal === 0 ? 0 : subtotal - discount + deliveryFee;    // Tổng cuối cùng

    // === XỬ LÝ VOUCHER ===

    /**
     * Áp dụng mã giảm giá
     * Gửi API để validate voucher
     */
    const applyPromoCode = async () => {
        setPromoError('');
        const code = promoCode.trim().toUpperCase();
        
        if (!code) {
            setPromoError('Vui lòng nhập mã giảm giá');
            return;
        }

        try {
            const response = await axios.post(`${url}/api/voucher/validate`, {
                code,
                orderAmount: subtotal
            });

            if (response.data.success) {
                const voucher = response.data.data;
                setAppliedVoucher({
                    code: voucher.code,
                    type: voucher.type,
                    value: voucher.value,
                    minOrder: voucher.minOrder,
                    description: voucher.description,
                    discount: voucher.discount
                });
                setPromoError('');
            } else {
                setPromoError(response.data.message);
            }
        } catch (error) {
            setPromoError('Lỗi kiểm tra mã giảm giá');
        }
    };

    /**
     * Xóa voucher đã áp dụng
     */
    const removeVoucher = () => {
        setAppliedVoucher(null);
        setPromoCode('');
    };

    /**
     * Chuyển đến trang thanh toán
     * Lưu voucher vào localStorage để sử dụng ở trang PlaceOrder
     */
    const handleCheckout = () => {
        if (appliedVoucher) {
            localStorage.setItem('appliedVoucher', JSON.stringify(appliedVoucher));
        } else {
            localStorage.removeItem('appliedVoucher');
        }
        navigate('/order');
    };

    return (
        <div className='cart'>
            {/* Danh sách món trong giỏ */}
            <div className="cart-items">
                <div className="cart-items-title">
                    <p>Sản phẩm</p>
                    <p>Tên món</p>
                    <p>Giá</p>
                    <p>Số lượng</p>
                    <p>Tổng cộng</p>
                    <p>Xóa</p>
                </div>
                <br />
                <hr />
                
                {/* Hiển thị từng món trong giỏ */}
                {food_list.map((item) => {
                    if (cartItems[item._id] > 0) {
                        return (
                            <div key={item._id}> 
                                <div className='cart-items-title cart-items-item'>
                                    <img src={url + "/images/" + item.image} alt="" />
                                    <p>{item.name}</p>
                                    <p>{item.price}.000 VND</p>
                                    <p>{cartItems[item._id]}</p>
                                    <p>{item.price * cartItems[item._id]}.000 VND</p>
                                    <p onClick={() => removeFromCart(item._id)} className='cross'>x</p>
                                </div>
                                <hr />
                            </div>
                        );
                    }
                    return null;
                })}
                
                {/* Thông báo giỏ hàng trống */}
                {getTotalCartAmount() === 0 && (
                    <p className='empty-cart-message'>Giỏ hàng của bạn đang trống.</p>
                )}
            </div>
            
            {/* Phần tính tổng và voucher */}
            <div className="cart-bottom">
                {/* Tổng tiền */}
                <div className="cart-total">
                    <h2>Tổng Tiền Giỏ hàng</h2>
                    <div>
                        {/* Tổng phụ */}
                        <div className="cart-total-details">
                            <p>Tổng phụ</p>
                            <p>{subtotal}.000 VND</p>
                        </div>
                        <hr />
                        
                        {/* Hiển thị giảm giá nếu có */}
                        {appliedVoucher && appliedVoucher.type !== 'freeship' && (
                            <>
                                <div className="cart-total-details discount">
                                    <p>Giảm giá ({appliedVoucher.code})</p>
                                    <p>-{discount}.000 VND</p>
                                </div>
                                <hr />
                            </>
                        )}
                        
                        {/* Phí giao hàng */}
                        <div className="cart-total-details">
                            <p>Phí Giao hàng</p>
                            <p>
                                {appliedVoucher?.type === 'freeship' ? (
                                    <span className="free-ship">
                                        <s>{baseDeliveryFee}.000</s> MIỄN PHÍ
                                    </span>
                                ) : (
                                    `${deliveryFee}.000 VND`
                                )}
                            </p>
                        </div>
                        <hr />
                        
                        {/* Tổng cuối cùng */}
                        <div className="cart-total-details">
                            <b>Tổng cộng</b>
                            <b>{totalAmount}.000 VND</b>
                        </div>
                    </div>
                    
                    {/* Nút thanh toán */}
                    <button onClick={handleCheckout} disabled={subtotal === 0}>
                        TIẾN HÀNH THANH TOÁN
                    </button>
                </div>
                
                {/* Phần nhập mã giảm giá */}
                <div className="cart-promocode">
                    <div>
                        <p>Nếu bạn có mã khuyến mãi, vui lòng nhập vào đây</p>
                        
                        {/* Hiển thị voucher đã áp dụng */}
                        {appliedVoucher ? (
                            <div className="applied-voucher">
                                <div className="voucher-info">
                                    <span className="voucher-code">🎁 {appliedVoucher.code}</span>
                                    <span className="voucher-desc">{appliedVoucher.description}</span>
                                </div>
                                <button onClick={removeVoucher} className="btn-remove">Xóa</button>
                            </div>
                        ) : (
                            <>
                                {/* Input nhập mã */}
                                <div className='cart-promocode-input'>
                                    <input 
                                        type="text" 
                                        placeholder='Nhập mã giảm giá' 
                                        value={promoCode}
                                        onChange={(e) => setPromoCode(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && applyPromoCode()}
                                    />
                                    <button onClick={applyPromoCode}>Áp dụng</button>
                                </div>
                                {promoError && <p className="promo-error">{promoError}</p>}
                            </>
                        )}

                        {/* Danh sách voucher có sẵn */}
                        {availableVouchers.length > 0 && (
                            <div className="available-vouchers">
                                <p className="voucher-title">Mã có sẵn:</p>
                                <div className="voucher-list">
                                    {availableVouchers.map((voucher) => (
                                        <div 
                                            key={voucher._id} 
                                            className="voucher-item"
                                            onClick={() => { setPromoCode(voucher.code); }}
                                        >
                                            <span className="code">{voucher.code}</span>
                                            <span className="desc">{voucher.description}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Cart;