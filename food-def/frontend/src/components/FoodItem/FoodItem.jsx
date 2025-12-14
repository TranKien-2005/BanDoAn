/**
 * FOOD ITEM - Component hiển thị món ăn
 * Hiển thị: hình ảnh, tên, giá, mô tả, nút thêm/bớt
 * Chức năng: thêm vào giỏ hàng, xem chi tiết
 */

import React, { useContext } from 'react'
import { Link } from 'react-router-dom'
import './FoodItem.css'
import { assets } from '../../assets/assets'
import { StoreContext } from '../../context/StoreContext'

const FoodItem = ({ id, name, price, description, image, foodCode }) => {

    const { cartItems, addToCart, removeFromCart, url, token, setShowLogin } = useContext(StoreContext);

    const handleAddToCart = (itemId) => {
        if (!token) {
            alert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!');
            setShowLogin(true);
            return;
        }
        addToCart(itemId);
    };

    const handleRemoveFromCart = (itemId) => {
        if (!token) {
            alert('Vui lòng đăng nhập!');
            setShowLogin(true);
            return;
        }
        removeFromCart(itemId);
    };

    return (
        <div className='food-item'>
            <div className="food-item-img-container">
                <Link to={`/food/${id}`}>
                    <img className='food-item-image' src={url + "/images/" + image} alt="" />
                </Link>
                {!cartItems || !cartItems[id]
                    ? <img className='add' onClick={() => handleAddToCart(id)} src={assets.add_icon_white} alt="" />
                    : <div className="food-item-counter">
                        <img onClick={() => handleRemoveFromCart(id)} src={assets.remove_icon_red} alt="" />
                        <p>{cartItems[id]}</p>
                        <img onClick={() => handleAddToCart(id)} src={assets.add_icon_green} alt="" />
                    </div>
                }
            </div>
            <div className="food-item-info">
                <div className="food-item-name-rating">
                    <Link to={`/food/${id}`} className="food-item-name-link">
                        <p>{name}</p>
                    </Link>
                    <img src={assets.rating_starts} alt="" />
                </div>
                {foodCode && <span className="food-item-code">Mã: {foodCode}</span>}
                <p className='food-item-desc'>{description}</p>
                <p className='food-item-price'>{price}.000 VND</p>
            </div>
        </div>
    )
}

export default FoodItem