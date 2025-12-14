/**
 * STAFF ADMIN - Trang quản lý nhân viên
 * Hiển thị: danh sách nhân viên, thông tin, quyền hạn
 * Chức năng: thêm/sửa/xóa nhân viên, đổi mật khẩu, phân quyền
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import './Staff.css';

const Staff = ({ url }) => {
    const [staffList, setStaffList] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [editingStaff, setEditingStaff] = useState(null);
    const [loading, setLoading] = useState(false);
    
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'staff'
    });
    
    const [newPassword, setNewPassword] = useState('');

    const fetchStaffList = async () => {
        try {
            const token = localStorage.getItem('adminToken');
            const response = await axios.get(`${url}/api/staff/list`, {
                headers: { token }
            });
            if (response.data.success) {
                setStaffList(response.data.data);
            }
        } catch (error) {
            console.log(error);
            toast.error('Lỗi tải danh sách');
        }
    };

    useEffect(() => {
        fetchStaffList();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        
        try {
            const token = localStorage.getItem('adminToken');
            
            if (editingStaff) {
                // Cập nhật
                const response = await axios.post(`${url}/api/staff/update`, {
                    staffId: editingStaff._id,
                    ...formData
                }, { headers: { token } });
                
                if (response.data.success) {
                    toast.success('Cập nhật thành công');
                    closeModal();
                    fetchStaffList();
                } else {
                    toast.error(response.data.message);
                }
            } else {
                // Thêm mới
                const response = await axios.post(`${url}/api/staff/add`, formData, {
                    headers: { token }
                });
                
                if (response.data.success) {
                    toast.success('Thêm nhân viên thành công');
                    closeModal();
                    fetchStaffList();
                } else {
                    toast.error(response.data.message);
                }
            }
        } catch (error) {
            toast.error('Có lỗi xảy ra');
        }
        setLoading(false);
    };


    const handleToggleActive = async (staff) => {
        try {
            const token = localStorage.getItem('adminToken');
            const response = await axios.post(`${url}/api/staff/update`, {
                staffId: staff._id,
                isActive: !staff.isActive
            }, { headers: { token } });
            
            if (response.data.success) {
                toast.success(staff.isActive ? 'Đã vô hiệu hóa' : 'Đã kích hoạt');
                fetchStaffList();
            }
        } catch (error) {
            toast.error('Có lỗi xảy ra');
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (newPassword.length < 8) {
            toast.error('Mật khẩu phải có ít nhất 8 ký tự');
            return;
        }
        
        try {
            const token = localStorage.getItem('adminToken');
            const response = await axios.post(`${url}/api/staff/reset-password`, {
                staffId: editingStaff._id,
                newPassword
            }, { headers: { token } });
            
            if (response.data.success) {
                toast.success('Đổi mật khẩu thành công');
                setShowPasswordModal(false);
                setNewPassword('');
            } else {
                toast.error(response.data.message);
            }
        } catch (error) {
            toast.error('Có lỗi xảy ra');
        }
    };

    const handleDelete = async (staffId) => {
        if (!window.confirm('Bạn có chắc muốn xóa nhân viên này?')) return;
        
        try {
            const token = localStorage.getItem('adminToken');
            const response = await axios.post(`${url}/api/staff/delete`, { staffId }, {
                headers: { token }
            });
            
            if (response.data.success) {
                toast.success('Xóa thành công');
                fetchStaffList();
            } else {
                toast.error(response.data.message);
            }
        } catch (error) {
            toast.error('Có lỗi xảy ra');
        }
    };

    const openAddModal = () => {
        setEditingStaff(null);
        setFormData({ name: '', email: '', password: '', role: 'staff' });
        setShowModal(true);
    };

    const openEditModal = (staff) => {
        setEditingStaff(staff);
        setFormData({
            name: staff.name,
            email: staff.email,
            password: '',
            role: staff.role
        });
        setShowModal(true);
    };

    const openPasswordModal = (staff) => {
        setEditingStaff(staff);
        setNewPassword('');
        setShowPasswordModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingStaff(null);
        setFormData({ name: '', email: '', password: '', role: 'staff' });
    };

    const getRoleBadge = (role) => {
        return role === 'admin' 
            ? <span className="role-badge admin">Quản lý</span>
            : <span className="role-badge staff">Nhân viên</span>;
    };

    return (
        <div className="staff-container">
            <div className="staff-header">
                <h2>Quản lý tài khoản</h2>
                <button className="add-btn" onClick={openAddModal}>
                    + Thêm nhân viên
                </button>
            </div>

            <div className="staff-table-container">
                <table className="staff-table">
                    <thead>
                        <tr>
                            <th>Tên</th>
                            <th>Email</th>
                            <th>Vai trò</th>
                            <th>Trạng thái</th>
                            <th>Ngày tạo</th>
                            <th>Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        {staffList.map(staff => (
                            <tr key={staff._id}>
                                <td>{staff.name}</td>
                                <td>{staff.email}</td>
                                <td>{getRoleBadge(staff.role)}</td>
                                <td>
                                    <span className={`status-badge ${staff.isActive ? 'active' : 'inactive'}`}>
                                        {staff.isActive ? 'Hoạt động' : 'Vô hiệu'}
                                    </span>
                                </td>
                                <td>{new Date(staff.createdAt).toLocaleDateString('vi-VN')}</td>
                                <td className="actions">
                                    <button className="edit-btn" onClick={() => openEditModal(staff)}>
                                        Sửa
                                    </button>
                                    <button className="password-btn" onClick={() => openPasswordModal(staff)}>
                                        Đổi MK
                                    </button>
                                    <button 
                                        className={staff.isActive ? 'disable-btn' : 'enable-btn'}
                                        onClick={() => handleToggleActive(staff)}
                                    >
                                        {staff.isActive ? 'Vô hiệu' : 'Kích hoạt'}
                                    </button>
                                    <button className="delete-btn" onClick={() => handleDelete(staff._id)}>
                                        Xóa
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>


            {/* Modal thêm/sửa */}
            {showModal && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <h3>{editingStaff ? 'Sửa thông tin' : 'Thêm nhân viên'}</h3>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Họ tên</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={e => setFormData({...formData, name: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={e => setFormData({...formData, email: e.target.value})}
                                    required
                                />
                            </div>
                            {!editingStaff && (
                                <div className="form-group">
                                    <label>Mật khẩu</label>
                                    <input
                                        type="password"
                                        value={formData.password}
                                        onChange={e => setFormData({...formData, password: e.target.value})}
                                        required
                                        minLength={8}
                                    />
                                </div>
                            )}
                            <div className="form-group">
                                <label>Vai trò</label>
                                <select
                                    value={formData.role}
                                    onChange={e => setFormData({...formData, role: e.target.value})}
                                >
                                    <option value="staff">Nhân viên</option>
                                    <option value="admin">Quản lý</option>
                                </select>
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="cancel-btn" onClick={closeModal}>
                                    Hủy
                                </button>
                                <button type="submit" className="submit-btn" disabled={loading}>
                                    {loading ? 'Đang xử lý...' : (editingStaff ? 'Cập nhật' : 'Thêm')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal đổi mật khẩu */}
            {showPasswordModal && (
                <div className="modal-overlay" onClick={() => setShowPasswordModal(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <h3>Đổi mật khẩu - {editingStaff?.name}</h3>
                        <form onSubmit={handleResetPassword}>
                            <div className="form-group">
                                <label>Mật khẩu mới</label>
                                <input
                                    type="password"
                                    value={newPassword}
                                    onChange={e => setNewPassword(e.target.value)}
                                    required
                                    minLength={8}
                                    placeholder="Tối thiểu 8 ký tự"
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="cancel-btn" onClick={() => setShowPasswordModal(false)}>
                                    Hủy
                                </button>
                                <button type="submit" className="submit-btn">
                                    Đổi mật khẩu
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Staff;
