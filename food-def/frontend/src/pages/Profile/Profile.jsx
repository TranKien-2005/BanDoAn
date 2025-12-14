/**
 * PROFILE - Trang hồ sơ cá nhân
 * Hiển thị: thông tin cá nhân, địa chỉ, bảo mật, điểm thưởng
 * Chức năng: cập nhật thông tin, quản lý địa chỉ, đổi mật khẩu, đăng xuất
 */

import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import './Profile.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';

const Profile = () => {
    // === HOOKS & STATE ===
    const { url, token, setToken } = useContext(StoreContext);
    const navigate = useNavigate();
    
    const [activeTab, setActiveTab] = useState('info');       // Tab đang active
    const [profile, setProfile] = useState(null);            // Dữ liệu profile
    const [loading, setLoading] = useState(true);            // Trạng thái loading
    
    // Form cập nhật thông tin cơ bản
    const [formData, setFormData] = useState({ 
        name: '', 
        phone: '' 
    });
    
    // Form đổi mật khẩu
    const [passwordForm, setPasswordForm] = useState({ 
        new: '', 
        confirm: '' 
    });
    
    // Form thêm địa chỉ
    const [addressForm, setAddressForm] = useState({
        label: 'Nhà', 
        fullName: '', 
        phone: '', 
        street: '', 
        city: '', 
        isDefault: false
    });
    
    const [showAddressForm, setShowAddressForm] = useState(false); // Hiện form thêm địa chỉ

    // === LOAD DỮ LIỆU ===
    useEffect(() => {
        if (token) fetchProfile();
    }, [token]);

    /**
     * Lấy thông tin profile từ API
     */
    const fetchProfile = async () => {
        try {
            const response = await axios.post(url + "/api/profile/get", {}, { headers: { token } });
            if (response.data.success) {
                setProfile(response.data.data);
                // Điền dữ liệu vào form
                setFormData({ 
                    name: response.data.data.name || '', 
                    phone: response.data.data.phone || '' 
                });
            }
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    // === XỬ LÝ CẬP NHẬT ===

    /**
     * Cập nhật thông tin cá nhân (name, phone)
     */
    const handleUpdate = async (field, value) => {
        try {
            const response = await axios.post(url + "/api/profile/update", { [field]: value }, { headers: { token } });
            if (response.data.success) {
                setProfile(response.data.data);
                alert("Cập nhật thành công!");
            }
        } catch (error) {
            alert("Lỗi khi cập nhật");
        }
    };

    /**
     * Thêm địa chỉ mới
     */
    const handleAddAddress = async () => {
        try {
            const response = await axios.post(url + "/api/profile/address/add", addressForm, { headers: { token } });
            if (response.data.success) {
                setProfile({ ...profile, addresses: response.data.data });
                setShowAddressForm(false);
                // Reset form
                setAddressForm({ 
                    label: 'Nhà', 
                    fullName: '', 
                    phone: '', 
                    street: '', 
                    city: '', 
                    isDefault: false 
                });
            }
        } catch (error) {
            alert("Lỗi");
        }
    };

    /**
     * Xóa địa chỉ
     */
    const handleDeleteAddress = async (addressId) => {
        if (!window.confirm("Xóa địa chỉ này?")) return;
        
        try {
            const response = await axios.post(url + "/api/profile/address/delete", { addressId }, { headers: { token } });
            if (response.data.success) {
                setProfile({ ...profile, addresses: response.data.data });
            } else {
                alert(response.data.message);
            }
        } catch (error) {
            alert("Lỗi");
        }
    };

    /**
     * Đăng xuất
     * Xóa token và chuyển về trang chủ
     */
    const handleLogout = () => {
        localStorage.removeItem("token");
        setToken("");
        navigate("/");
    };

    // === RENDER CONDITIONS ===
    if (loading) return <div className="profile-loading">Đang tải...</div>;
    if (!token) return <div className="profile-loading">Vui lòng đăng nhập</div>;

    // Tạo avatar từ chữ cái đầu tên
    const initial = (profile?.name?.charAt(0) || 'U').toUpperCase();

    return (
        <div className="profile-container">
            {/* Sidebar - Menu điều hướng */}
            <div className="profile-sidebar">
                {/* Avatar và thông tin cơ bản */}
                <div className="profile-avatar-box">
                    <div 
                        className="avatar-initial" 
                        style={{ backgroundColor: `hsl(${initial.charCodeAt(0) * 10}, 60%, 50%)` }}
                    >
                        {initial}
                    </div>
                    <h3>{profile?.name}</h3>
                    <p>{profile?.email}</p>
                </div>
                
                {/* Menu tabs */}
                <ul className="profile-menu">
                    <li 
                        className={activeTab === 'info' ? 'active' : ''} 
                        onClick={() => setActiveTab('info')}
                    >
                        👤 Thông tin
                    </li>
                    <li 
                        className={activeTab === 'address' ? 'active' : ''} 
                        onClick={() => setActiveTab('address')}
                    >
                        📍 Địa chỉ
                    </li>
                    <li 
                        className={activeTab === 'security' ? 'active' : ''} 
                        onClick={() => setActiveTab('security')}
                    >
                        🔒 Bảo mật
                    </li>
                    <li 
                        className={activeTab === 'points' ? 'active' : ''} 
                        onClick={() => setActiveTab('points')}
                    >
                        🎁 Điểm thưởng
                    </li>
                    <li onClick={() => navigate('/myorders')}>
                        📦 Đơn hàng
                    </li>
                    <li className="logout" onClick={handleLogout}>
                        🚪 Đăng xuất
                    </li>
                </ul>
            </div>

            {/* Content - Nội dung các tab */}
            <div className="profile-content">
                {/* Tab thông tin cá nhân */}
                {activeTab === 'info' && (
                    <div className="tab-content">
                        <h2>Thông tin cá nhân</h2>
                        <div className="info-grid">
                            {/* Email (không thể sửa) */}
                            <div className="info-box">
                                <label>Email</label>
                                <input type="email" value={profile?.email || ''} disabled />
                                <span className="hint">Không thể thay đổi</span>
                            </div>
                            
                            {/* Họ tên */}
                            <div className="info-box">
                                <label>Họ tên</label>
                                <input 
                                    value={formData.name} 
                                    onChange={(e) => setFormData({...formData, name: e.target.value})} 
                                />
                                <button onClick={() => handleUpdate('name', formData.name)}>
                                    Lưu
                                </button>
                            </div>
                            
                            {/* Số điện thoại */}
                            <div className="info-box">
                                <label>Số điện thoại</label>
                                <input 
                                    value={formData.phone} 
                                    onChange={(e) => setFormData({...formData, phone: e.target.value})} 
                                    placeholder="Nhập SĐT" 
                                />
                                <button onClick={() => handleUpdate('phone', formData.phone)}>
                                    Lưu
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab địa chỉ giao hàng */}
                {activeTab === 'address' && (
                    <div className="tab-content">
                        <h2>Địa chỉ giao hàng</h2>
                        <div className="address-grid">
                            {/* Hiển thị các địa chỉ đã lưu */}
                            {profile?.addresses?.map((addr) => (
                                <div key={addr._id} className={`address-box ${addr.isDefault ? 'default' : ''}`}>
                                    <div className="address-header">
                                        <span className="label">{addr.label}</span>
                                        {addr.isDefault && <span className="badge">Mặc định</span>}
                                    </div>
                                    <p><strong>{addr.fullName}</strong></p>
                                    <p>{addr.phone}</p>
                                    <p>{addr.street}, {addr.city}</p>
                                    <button 
                                        className="btn-delete" 
                                        onClick={() => handleDeleteAddress(addr._id)}
                                    >
                                        Xóa
                                    </button>
                                </div>
                            ))}
                            
                            {/* Nút thêm địa chỉ mới hoặc form thêm */}
                            {!showAddressForm ? (
                                <div className="address-box add-new" onClick={() => setShowAddressForm(true)}>
                                    <span>+ Thêm địa chỉ mới</span>
                                </div>
                            ) : (
                                <div className="address-box form">
                                    <select 
                                        value={addressForm.label} 
                                        onChange={(e) => setAddressForm({...addressForm, label: e.target.value})}
                                    >
                                        <option value="Nhà">Nhà</option>
                                        <option value="Công ty">Công ty</option>
                                    </select>
                                    <input 
                                        placeholder="Họ tên" 
                                        value={addressForm.fullName} 
                                        onChange={(e) => setAddressForm({...addressForm, fullName: e.target.value})} 
                                    />
                                    <input 
                                        placeholder="SĐT" 
                                        value={addressForm.phone} 
                                        onChange={(e) => setAddressForm({...addressForm, phone: e.target.value})} 
                                    />
                                    <input 
                                        placeholder="Địa chỉ" 
                                        value={addressForm.street} 
                                        onChange={(e) => setAddressForm({...addressForm, street: e.target.value})} 
                                    />
                                    <input 
                                        placeholder="Thành phố" 
                                        value={addressForm.city} 
                                        onChange={(e) => setAddressForm({...addressForm, city: e.target.value})} 
                                    />
                                    <label>
                                        <input 
                                            type="checkbox" 
                                            checked={addressForm.isDefault} 
                                            onChange={(e) => setAddressForm({...addressForm, isDefault: e.target.checked})} 
                                        /> 
                                        Mặc định
                                    </label>
                                    <div className="btns">
                                        <button onClick={handleAddAddress}>Lưu</button>
                                        <button className="cancel" onClick={() => setShowAddressForm(false)}>Hủy</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Tab bảo mật */}
                {activeTab === 'security' && (
                    <div className="tab-content">
                        <h2>Bảo mật</h2>
                        <div className="info-grid">
                            <div className="info-box">
                                <label>Mật khẩu mới</label>
                                <input 
                                    type="password" 
                                    value={passwordForm.new} 
                                    onChange={(e) => setPasswordForm({...passwordForm, new: e.target.value})} 
                                    placeholder="Nhập mật khẩu mới" 
                                />
                            </div>
                            <div className="info-box">
                                <label>Xác nhận</label>
                                <input 
                                    type="password" 
                                    value={passwordForm.confirm} 
                                    onChange={(e) => setPasswordForm({...passwordForm, confirm: e.target.value})} 
                                    placeholder="Nhập lại mật khẩu" 
                                />
                                <button onClick={() => alert('Chức năng đang phát triển')}>
                                    Đổi mật khẩu
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab điểm thưởng */}
                {activeTab === 'points' && (
                    <div className="tab-content">
                        <h2>Điểm thưởng</h2>
                        <div className="points-display">
                            <div className="points-big">{profile?.loyaltyPoints || 0}</div>
                            <p>điểm</p>
                        </div>
                        <p className="points-info">Mỗi 10.000đ = 1 điểm • 100 điểm = giảm 10.000đ</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Profile;