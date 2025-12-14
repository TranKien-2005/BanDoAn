/**
 * LIST ADMIN - Trang danh sách món ăn
 * Hiển thị: danh sách món ăn, tìm kiếm, phân trang
 * Chức năng: xóa món ăn, chỉnh sửa thông tin
 */

import React, { useEffect, useState } from "react";
import "./List.css";
import axios from "axios";
import { toast } from "react-toastify";

const List = ({ url }) => {
  const [list, setList] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const itemsPerPage = 8;

  const fetchList = async () => {
    const response = await axios.get(`${url}/api/food/list`);
    if (response.data.success) {
      setList(response.data.data);
    } else {
      toast.error("Lỗi khi tải danh sách");
    }
  };

  const removeFood = async (foodId) => {
    if (!window.confirm('Bạn có chắc muốn xóa món ăn này?')) return;
    
    const response = await axios.post(`${url}/api/food/remove`, { id: foodId });
    if (response.data.success) {
      toast.success(response.data.message || "Đã xóa món ăn thành công");
      fetchList();
    } else {
      toast.error("Lỗi khi xóa món ăn");
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  // Filter and pagination
  const filteredList = list.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredList.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filteredList.slice(startIndex, endIndex);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  return (
    <div className="list-page">
      <div className="list-header">
        <h2>📋 Danh Sách Sản Phẩm</h2>
        <p className="list-count">Tổng: {filteredList.length} món ăn</p>
      </div>

      <div className="list-search">
        <input
          type="text"
          placeholder="🔍 Tìm kiếm theo tên hoặc danh mục..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="list-table">
        <div className="list-table-format title">
          <b>Ảnh</b>
          <b>Tên</b>
          <b>Mã</b>
          <b>Danh mục</b>
          <b>Giá</b>
          <b>Hành động</b>
        </div>
    
        {currentItems.length > 0 ? (
          currentItems.map((item, index) => (
            <div key={index} className="list-table-format">
              <img src={`${url}/images/` + item.image} alt={item.name} />
              <p className="item-name">{item.name}</p>
              <p className="item-code">{item.foodCode || '-'}</p>
              <p className="item-category">{item.category}</p>
              <p className="item-price">{item.price}.000đ</p>
              <button 
                onClick={() => removeFood(item._id)} 
                className="btn-delete"
                title="Xóa món ăn" 
              >
                🗑️
              </button>
            </div>
          ))
        ) : (
          <div className="no-data">
            {searchTerm ? 'Không tìm thấy món ăn phù hợp' : 'Chưa có món ăn nào'}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button 
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="pagination-btn"
          >
            « Trước
          </button>
          
          {[...Array(totalPages)].map((_, index) => (
            <button
              key={index + 1}
              onClick={() => setCurrentPage(index + 1)}
              className={`pagination-btn ${currentPage === index + 1 ? 'active' : ''}`}
            >
              {index + 1}
            </button>
          ))}

          <button 
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="pagination-btn"
          >
            Sau »
          </button>
        </div>
      )}
    </div>
  );
};

export default List;