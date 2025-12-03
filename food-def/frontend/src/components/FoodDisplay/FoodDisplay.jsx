import React, { useContext, useState, useEffect } from 'react'
import './FoodDisplay.css'
import { StoreContext } from '../../context/StoreContext'
import FoodItem from '../FoodItem/FoodItem'

const FoodDisplay = ({ category }) => {

  const { food_list } = useContext(StoreContext)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  // Lọc theo category
  const filteredList = food_list.filter(item => 
    category === "All" || category === item.category
  )

  // Tính toán phân trang
  const totalPages = Math.ceil(filteredList.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const currentItems = filteredList.slice(startIndex, startIndex + itemsPerPage)

  // Reset về trang 1 khi đổi category
  useEffect(() => {
    setCurrentPage(1)
  }, [category])

  return (
    <div className='food-display' id='food-display'>
      <h2>Các món ăn hàng đầu</h2>
      <div className="food-display-list">
        {currentItems.map((item, index) => (
          <FoodItem 
            key={item._id || index} 
            id={item._id} 
            name={item.name} 
            description={item.description} 
            price={item.price} 
            image={item.image}
            foodCode={item.foodCode}
          />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button 
            className="pagination-btn"
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
          >
            ← Trước
          </button>

          <div className="pagination-numbers">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                className={`pagination-num ${currentPage === page ? 'active' : ''}`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}
          </div>

          <button 
            className="pagination-btn"
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
          >
            Sau →
          </button>
        </div>
      )}
    </div>
  )
}

export default FoodDisplay