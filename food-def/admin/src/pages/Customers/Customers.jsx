import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Customers.css'; 

const Customers = ({ url }) => {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchCustomers = async () => {
        try {
            const response = await axios.get(`${url}/api/customer/list`);

            if (response.data.success) {
                setCustomers(response.data.data);
            } else {
                alert("Lỗi khi tải danh sách khách hàng");
            }
        } catch (error) {
            console.error("Lỗi kết nối API khách hàng:", error);
            alert("Lỗi kết nối server.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCustomers();
    }, []);
    
    return (
        <div className='customer-list list add flex-col'>
            <h3>Danh sách Khách hàng</h3>
            {loading ? <p>Đang tải...</p> : (
                <div className="list-table">
                    <div className="list-table-format title">
                        <b>ID</b>
                        <b>Tên Khách hàng</b>
                        <b>Email</b>
                        <b>Role</b>
                    </div>
                    {customers.map((customer, index) => (
                        <div key={customer._id} className="list-table-format">
                            <p>{customer._id}</p>
                            <p>{customer.name}</p>
                            <p>{customer.email}</p>
                            <p>{customer.role}</p>
                        </div>
                    ))}
                </div>
            )}
            {customers.length === 0 && !loading && <p>Chưa có khách hàng nào được đăng ký.</p>}
        </div>
    );
};

export default Customers;