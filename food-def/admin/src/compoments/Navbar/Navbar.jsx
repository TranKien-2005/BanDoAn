import React from 'react';
import './Navbar.css';
import { assets } from '../../assets/assets';

const Navbar = () => {
  return (
    <div className='admin-navbar'> 
      <div className="navbar-left">
        <img className='logo' src={assets.logo} alt="Tomato Logo" />
      </div>
      <div className="navbar-right">
        <img 
          className='profile-avatar' 
          src={assets.profile_icon} 
          alt="Profile Icon" 
        />
      </div>
    </div>
  );
};

export default Navbar;