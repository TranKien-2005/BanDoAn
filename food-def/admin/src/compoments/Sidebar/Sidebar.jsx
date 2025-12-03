
import React from 'react';
import './Sidebar.css';
import { assets } from '../../assets/assets';
import { NavLink, useLocation } from 'react-router-dom';

const Sidebar = () => {

    const location = useLocation();

    const isActive = (path) => location.pathname === path;

    return (
        <div className='sidebar-container'> 
            <div className="sidebar-menu"> 
                <NavLink 
                    to='/add' 
                    className={`sidebar-link ${isActive('/add') ? 'active' : ''}`}
                >
                    <img src={assets.add_icon} alt="Thêm Icon" className="link-icon" /> 
                    <span className="link-text">Thêm sản phẩm</span>
                </NavLink>
                <NavLink 
                    to='/list' 
                    className={`sidebar-link ${isActive('/list') ? 'active' : ''}`}
                >
                    <img src={assets.list_icon || assets.order_icon} alt="List Icon" className="link-icon" /> 
                    <span className="link-text">Danh sách sản phẩm</span>
                </NavLink>
                <NavLink 
                    to='/orders' 
                    className={`sidebar-link ${isActive('/orders') ? 'active' : ''}`}
                >
                    <img src={assets.parcel_icon || assets.order_icon} alt="Orders Icon" className="link-icon" />
                    <span className="link-text">Đơn hàng</span>
                </NavLink>
                <NavLink 
                    to='/chat' 
                    className={`sidebar-link ${isActive('/chat') ? 'active' : ''}`}
                >
                    <span className="link-icon">💬</span>
                    <span className="link-text">Hỗ trợ chat</span>
                </NavLink>
                <NavLink 
                    to='/vouchers' 
                    className={`sidebar-link ${isActive('/vouchers') ? 'active' : ''}`}
                >
                    <span className="link-icon">🎁</span>
                    <span className="link-text">Mã giảm giá</span>
                </NavLink>
                <NavLink 
                    to='/reports' 
                    className={`sidebar-link ${isActive('/reports') ? 'active' : ''}`}
                >
                    <span className="link-icon">📊</span>
                    <span className="link-text">Báo cáo</span>
                </NavLink>

            </div>
        </div>
    );
};

export default Sidebar;