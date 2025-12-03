import React, { useContext, useState, useEffect } from 'react';
import './Cart.css';
import { StoreContext } from '../../context/StoreContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Cart = () => {
  const { cartItems, food_list, removeFromCart, getTotalCartAmount, url } = useContext(StoreContext);
  const navigate = useNavigate();
  
  const [promoCode, setPromoCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [promoError, setPromoError] = useState('');
  const [availableVouchers, setAvailableVouchers] = useState([]);

  // Load voucher từ API
  useEffect(() => {
    axios.get(`${url}/api/voucher/active`).then(res => {
      if (res.data.success) {
        setAvailableVouchers(res.data.data);
      }
    });
  }, [url]);

  const subtotal = getTotalCartAmount();
  const baseDeliveryFee = subtotal === 0 ? 0 : 20; // 20k phí ship

  // Tính giảm giá
  const calculateDiscount = () => {
    if (!appliedVoucher) return 0;
    
    if (appliedVoucher.type === 'percent') {
      return Math.floor(subtotal * appliedVoucher.value / 100);
    } else if (appliedVoucher.type === 'fixed') {
      return appliedVoucher.value;
    }
    return 0;
  };

  const discount = calculateDiscount();
  const deliveryFee = appliedVoucher?.type === 'freeship' ? 0 : baseDeliveryFee;
  const totalAmount = subtotal === 0 ? 0 : subtotal - discount + deliveryFee;

  // Áp dụng mã giảm giá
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

  // Xóa mã giảm giá
  const removeVoucher = () => {
    setAppliedVoucher(null);
    setPromoCode('');
  };

  // Lưu voucher vào localStorage để dùng ở trang thanh toán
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
        {food_list.map((item) => {
          if (cartItems[item._id] > 0) {
            return (
              <div key={item._id}> 
                <div className='cart-items-title cart-items-item'>
                  <img src={url+"/images/"+item.image} alt="" />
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
        {getTotalCartAmount() === 0 && <p className='empty-cart-message'>Giỏ hàng của bạn đang trống.</p>}
      </div>
      <div className="cart-bottom">
        <div className="cart-total">
          <h2>Tổng Tiền Giỏ hàng</h2>
          <div>
            <div className="cart-total-details">
              <p>Tổng phụ</p>
              <p>{subtotal}.000 VND</p>
            </div>
            <hr />
            {appliedVoucher && appliedVoucher.type !== 'freeship' && (
              <>
                <div className="cart-total-details discount">
                  <p>Giảm giá ({appliedVoucher.code})</p>
                  <p>-{discount}.000 VND</p>
                </div>
                <hr />
              </>
            )}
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
            <div className="cart-total-details">
              <b>Tổng cộng</b>
              <b>{totalAmount}.000 VND</b>
            </div>
          </div>
          <button onClick={handleCheckout} disabled={subtotal === 0}>
            TIẾN HÀNH THANH TOÁN
          </button>
        </div>
        <div className="cart-promocode">
          <div>
            <p>Nếu bạn có mã khuyến mãi, vui lòng nhập vào đây</p>
            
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
}

export default Cart;
