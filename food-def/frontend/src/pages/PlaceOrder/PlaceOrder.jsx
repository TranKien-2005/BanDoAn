import React, { useContext, useEffect, useState} from 'react';
import './PlaceOrder.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const PlaceOrder = () => {
    
    const {getTotalCartAmount, token, food_list, cartItems, url} = useContext(StoreContext);
    const subTotal = getTotalCartAmount();
    
    // Lấy voucher đã áp dụng từ Cart
    const [appliedVoucher, setAppliedVoucher] = useState(null);
    
    useEffect(() => {
        const savedVoucher = localStorage.getItem('appliedVoucher');
        if (savedVoucher) {
            setAppliedVoucher(JSON.parse(savedVoucher));
        }
    }, []);

    // Tính giảm giá
    const calculateDiscount = () => {
        if (!appliedVoucher) return 0;
        if (appliedVoucher.type === 'percent') {
            return Math.floor(subTotal * appliedVoucher.value / 100);
        } else if (appliedVoucher.type === 'fixed') {
            return appliedVoucher.value;
        }
        return 0;
    };

    const discount = calculateDiscount();
    const baseDeliveryFee = subTotal === 0 ? 0 : 20;
    const deliveryFee = appliedVoucher?.type === 'freeship' ? 0 : baseDeliveryFee;
    const finalTotal = subTotal === 0 ? 0 : subTotal - discount + deliveryFee;

    const [data, setData] = useState({
        lastName:"",
        email:"",
        street:"",
        city:"",
        country:"",
        phone:""
    });

    const [savedAddresses, setSavedAddresses] = useState([]);
    const [selectedAddress, setSelectedAddress] = useState('');

    // Lấy thông tin profile và địa chỉ đã lưu
    useEffect(() => {
        const fetchProfile = async () => {
            if (!token) return;
            try {
                const response = await axios.post(url + "/api/profile/get", {}, { headers: { token } });
                if (response.data.success) {
                    const profile = response.data.data;
                    setSavedAddresses(profile.addresses || []);
                    
                    // Tự động điền địa chỉ mặc định
                    const defaultAddress = profile.addresses?.find(addr => addr.isDefault);
                    if (defaultAddress) {
                        fillAddressData(defaultAddress, profile.email);
                        setSelectedAddress(defaultAddress._id);
                    } else if (profile.addresses?.length > 0) {
                        // Nếu không có mặc định, dùng địa chỉ đầu tiên
                        fillAddressData(profile.addresses[0], profile.email);
                        setSelectedAddress(profile.addresses[0]._id);
                    } else {
                        // Chỉ điền email nếu không có địa chỉ
                        setData(prev => ({ ...prev, email: profile.email || '' }));
                    }
                }
            } catch (error) {
                console.log("Lỗi khi lấy profile:", error);
            }
        };
        fetchProfile();
    }, [token, url]);

    const fillAddressData = (address, email) => {
        setData({
            lastName: address.fullName || '',
            email: email || '',
            street: address.street || '',
            city: address.city || '',
            country: address.country || 'Việt Nam',
            phone: address.phone || ''
        });
    };

    const handleAddressChange = (addressId) => {
        setSelectedAddress(addressId);
        if (addressId === 'new') {
            setData({
                lastName: "", email: data.email,
                street: "", city: "", country: "", phone: ""
            });
        } else {
            const address = savedAddresses.find(a => a._id === addressId);
            if (address) {
                fillAddressData(address, data.email);
            }
        }
    };

    const onChangeHandler = (event) =>{
        const name = event.target.name;
        const value = event.target.value;
        setData(data=>({...data,[name]:value}))
    }

    const PlaceOrder = async (event) => {
        event.preventDefault();
        
        let orderItems = [];
        // Sửa lỗi: Tạo bản sao đối tượng để tránh thay đổi state gốc food_list
        food_list.forEach((item) => {
            if (cartItems[item._id] > 0) {
                let itemInfo = { ...item }; 
                itemInfo["quantity"] = cartItems[item._id];
                orderItems.push(itemInfo);
            }
        }); 

        let orderData = {
            address: data,
            items: orderItems,
            amount: finalTotal, 
        };
        
        try {
            let response = await axios.post(url + "/api/order/place", orderData, {
                headers: { token }
            });

            if (response.data.success) {
                // Xóa voucher sau khi đặt hàng thành công
                localStorage.removeItem('appliedVoucher');
                const { session_url } = response.data;
                window.location.replace(session_url);
            } else {
                alert("Lỗi khi tạo đơn hàng. Vui lòng thử lại.");
            }
        } catch (error) {
            console.error("Lỗi API/Mạng:", error);
            alert("Đã xảy ra lỗi kết nối. Vui lòng kiểm tra Server Backend.");
        }
    }

    const navigate = useNavigate();

    useEffect(() => {
        if (!token) {
            navigate('/cart');
        }
        else if (getTotalCartAmount() === 0) {
            navigate('/cart');
        }
    }, [token]);

    return (
        <form onSubmit={PlaceOrder} className='place-order'>
            <div className="place-order-left">
                <p className="title">Thông tin Giao hàng</p>
                
                {savedAddresses.length > 0 && (
                    <div className="saved-addresses">
                        <label>Chọn địa chỉ đã lưu:</label>
                        <select value={selectedAddress} onChange={(e) => handleAddressChange(e.target.value)}>
                            {savedAddresses.map(addr => (
                                <option key={addr._id} value={addr._id}>
                                    {addr.label} - {addr.fullName}, {addr.street}, {addr.city}
                                </option>
                            ))}
                            <option value="new">+ Nhập địa chỉ mới</option>
                        </select>
                    </div>
                )}
                
                <div className="multi-fields">
                    <input required name='firstName' onChange={onChangeHandler} value={data.firstName}  type="text" placeholder='Tên'/>
                    <input required name='lastName' onChange={onChangeHandler} value={data.lastName} type="text" placeholder='Họ'/>
                </div>
                
                <input required name='email' onChange={onChangeHandler} value={data.email} type="email" placeholder='Địa chỉ Email'/>
                <input required name='street' onChange={onChangeHandler} value={data.street} type="text" placeholder='Địa chỉ đường'/>
                
                <div className="multi-fields">
                    <input required name='city' onChange={onChangeHandler} value={data.city} type="text" placeholder='Thành phố'/>
                    <input required name='country' onChange={onChangeHandler} value={data.country} type="text" placeholder='Quốc gia'/>
                </div>
                
                <div className="multi-fields">
                    <input required name='phone' onChange={onChangeHandler} value={data.phone} type="text" placeholder='Số điện thoại'/>
                </div>

            </div>
            <div className="place-order-right">
                <div className="cart-total">
                    <h2>Tổng Giỏ hàng</h2>
                    <div>
                        <div className="cart-total-details">
                            <p>Tổng phụ</p>
                            <p>{subTotal}.000 VND</p>
                        </div>
                        <hr />
                        {appliedVoucher && appliedVoucher.type !== 'freeship' && discount > 0 && (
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
                                    <span className="free-ship">MIỄN PHÍ</span>
                                ) : (
                                    `${deliveryFee}.000 VND`
                                )}
                            </p>
                        </div>
                        <hr />
                        <div className="cart-total-details">
                            <b>Tổng cộng</b>
                            <b>{finalTotal}.000 VND</b>
                        </div>
                        {appliedVoucher && (
                            <div className="applied-voucher-info">
                                🎁 Đã áp dụng: <strong>{appliedVoucher.code}</strong>
                            </div>
                        )}
                    </div>
                    <button type="submit">TIẾN HÀNH THANH TOÁN</button>
                </div>
            </div>
        </form>
    );
}

export default PlaceOrder;