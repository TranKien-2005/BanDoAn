/**
 * ADMIN APP.JSX - Ứng dụng quản trị
 * Quản lý: xác thực admin/staff, phân quyền, routing
 * Trang: đơn hàng, món ăn, voucher, nhân viên, chat, báo cáo
 */

import React, { useState, useEffect } from 'react'
import Navbar from './compoments/Navbar/Navbar'
import Sidebar from './compoments/Sidebar/Sidebar'
import { Routes, Route, Navigate } from 'react-router-dom'
import Add from './pages/Add/Add'
import List from './pages/List/List'
import Orders from './pages/Orders/Orders'
import Reports from './pages/Reports/Reports'
import ChatSupport from './pages/ChatSupport/ChatSupport'
import Vouchers from './pages/Vouchers/Vouchers'
import Staff from './pages/Staff/Staff'
import Login from './pages/Login/Login'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import axios from 'axios';

const App = () => {
  const url = "http://localhost:4000"
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      try {
        const response = await axios.get(`${url}/api/staff/me`, {
          headers: { token }
        });
        if (response.data.success) {
          setUser(response.data.user);
        } else {
          localStorage.removeItem('adminToken');
          localStorage.removeItem('adminUser');
        }
      } catch (error) {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminUser');
      }
    }
    setLoading(false);
  };

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    setUser(null);
  };

  if (loading) {
    return <div style={{display:'flex',justifyContent:'center',alignItems:'center',height:'100vh'}}>Đang tải...</div>;
  }

  if (!user) {
    return (
      <>
        <ToastContainer/>
        <Login url={url} onLogin={handleLogin} />
      </>
    );
  }

  // Kiểm tra quyền: admin có toàn quyền, staff chỉ xử lý đơn, chat, xem báo cáo
  const isAdmin = user.role === 'admin';

  return (
    <div>
      <ToastContainer/>
      <Navbar user={user} onLogout={handleLogout}/>
      <hr/>
      <div className="app-content">
        <Sidebar userRole={user.role}/>
        <Routes>
          {/* Admin only routes */}
          {isAdmin && <Route path='/add' element={<Add url={url} />}/>}
          {isAdmin && <Route path='/list' element={<List url={url} />}/>}
          {isAdmin && <Route path='/vouchers' element={<Vouchers url={url} />}/>}
          {isAdmin && <Route path='/staff' element={<Staff url={url} />}/>}
          
          {/* Staff + Admin routes */}
          <Route path='/orders' element={<Orders url={url} />}/>
          <Route path='/reports' element={<Reports url={url} />}/>
          <Route path='/chat' element={<ChatSupport url={url} />}/>
          
          {/* Default redirect */}
          <Route path='*' element={<Navigate to='/orders' replace />}/>
        </Routes>
      </div>
    </div>
  )
}

export default App
