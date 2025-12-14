import React from 'react';
import './Navbar.css';
import { assets } from '../../assets/assets';

const Navbar = ({ user, onLogout }) => {
  return (
    <div className='admin-navbar'> 
      <div className="navbar-left">
        <img className='logo' src={assets.logo} alt="Tomato Logo" />
      </div>
      <div className="navbar-right">
        {user && (
          <div className="user-info">
            <img 
              className='profile-avatar' 
              src={user.avatar || assets.profile_icon} 
              alt="Profile Icon" 
            />
            <div className="user-details">
              <span className="user-name">{user.name}</span>
              <span className={`user-role ${user.role}`}>
                {user.role === 'admin' ? 'Quản lý' : 'Nhân viên'}
              </span>
            </div>
            <button className="logout-btn" onClick={onLogout}>
              Đăng xuất
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Navbar;