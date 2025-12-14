/**
 * FOOD DETAIL - Trang chi tiết món ăn
 * Hiển thị: hình ảnh, thông tin, đánh giá, món liên quan
 * Chức năng: thêm vào giỏ, viết đánh giá, xem reviews
 */

import { useState, useEffect, useContext } from 'react';
import { useParams } from 'react-router-dom';
import './FoodDetail.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { assets } from '../../assets/assets';

const FoodDetail = () => {
    const { id } = useParams();
    const { url, token, food_list, addToCart, setShowLogin } = useContext(StoreContext);
    
    const [food, setFood] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [avgRating, setAvgRating] = useState(0);
    const [relatedFoods, setRelatedFoods] = useState([]);
    const [showReviewForm, setShowReviewForm] = useState(false);
    const [reviewData, setReviewData] = useState({
        rating: 5,
        comment: '',
        tags: []
    });
    const [ratingStats, setRatingStats] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });

    const reviewTags = ["Ngon", "Nóng hổi", "Đúng món", "Giao nhanh", "Đóng gói đẹp", "Phần lớn", "Giá hợp lý"];

    useEffect(() => {
        // Tìm món ăn từ food_list
        const foundFood = food_list.find(f => f._id === id);
        if (foundFood) {
            setFood(foundFood);
            fetchReviews(id);
            // Tìm món cùng loại và sắp xếp theo rating
            fetchRelatedFoods(foundFood.category);
        }
    }, [id, food_list]);

    const fetchReviews = async (foodId) => {
        try {
            const response = await axios.post(url + "/api/review/food", { foodId });
            if (response.data.success) {
                setReviews(response.data.data.reviews || []);
                setAvgRating(response.data.data.avgRating || 0);
                
                // Tính thống kê rating
                const stats = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
                (response.data.data.reviews || []).forEach(r => {
                    if (stats[r.rating] !== undefined) stats[r.rating]++;
                });
                setRatingStats(stats);
            }
        } catch (error) {
            console.log("Lỗi khi lấy đánh giá:", error);
        }
    };

    const fetchRelatedFoods = async (category) => {
        // Lấy tất cả món cùng loại (BAO GỒM cả món đang xem để xếp hạng đúng)
        const sameCategoryFoods = food_list.filter(f => f.category === category);
        
        // Lấy rating cho từng món
        const foodsWithRating = await Promise.all(
            sameCategoryFoods.map(async (f) => {
                try {
                    const res = await axios.post(url + "/api/review/food", { foodId: f._id });
                    return {
                        ...f,
                        avgRating: res.data.success ? res.data.data.avgRating : 0,
                        totalReviews: res.data.success ? res.data.data.totalReviews : 0,
                        isCurrent: f._id === id // Đánh dấu món đang xem
                    };
                } catch {
                    return { ...f, avgRating: 0, totalReviews: 0, isCurrent: f._id === id };
                }
            })
        );
        
        // Sắp xếp theo rating cao -> thấp, nếu rating bằng nhau thì theo số lượng review
        foodsWithRating.sort((a, b) => {
            if (b.avgRating !== a.avgRating) {
                return b.avgRating - a.avgRating;
            }
            return b.totalReviews - a.totalReviews;
        });
        
        setRelatedFoods(foodsWithRating.slice(0, 5));
    };

    const handleSubmitReview = async () => {
        if (!token) {
            alert("Vui lòng đăng nhập để đánh giá");
            return;
        }
        try {
            const response = await axios.post(url + "/api/review/create", {
                foodId: id,
                orderId: "general", // Cho phép đánh giá chung
                ...reviewData
            }, { headers: { token } });
            
            if (response.data.success) {
                alert("Đánh giá thành công!");
                setShowReviewForm(false);
                setReviewData({ rating: 5, comment: '', tags: [] });
                fetchReviews(id);
            } else {
                alert(response.data.message);
            }
        } catch (error) {
            console.log(error);
            alert("Lỗi khi gửi đánh giá");
        }
    };

    const toggleTag = (tag) => {
        if (reviewData.tags.includes(tag)) {
            setReviewData({ ...reviewData, tags: reviewData.tags.filter(t => t !== tag) });
        } else {
            setReviewData({ ...reviewData, tags: [...reviewData.tags, tag] });
        }
    };

    if (!food) return <div className="food-detail-loading">Đang tải...</div>;

    const totalReviews = reviews.length;

    return (
        <div className="food-detail-container">
            <div className="food-detail-main">
                {/* Left - Food Info */}
                <div className="food-detail-left">
                    <div className="food-hero">
                        <img src={url + "/images/" + food.image} alt={food.name} className="food-main-image" />
                        <div className="food-hero-info">
                            <span className="food-category-tag">{food.category}</span>
                            <h1>{food.name}</h1>
                            <div className="food-rating-summary">
                                <span className="stars">{'★'.repeat(Math.round(avgRating))}{'☆'.repeat(5 - Math.round(avgRating))}</span>
                                <span>{avgRating.toFixed(1)}</span>
                                <span>({totalReviews} đánh giá)</span>
                            </div>
                            <p className="food-description">{food.description}</p>
                            <div className="food-price">{food.price}.000 VND</div>
                            <button className="btn-add-cart" onClick={() => {
                                if (!token) {
                                    alert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!');
                                    setShowLogin(true);
                                    return;
                                }
                                addToCart(food._id);
                            }}>
                                + Thêm vào giỏ
                            </button>
                        </div>
                    </div>

                    {/* Reviews Section */}
                    <div className="reviews-section">
                        <div className="reviews-header">
                            <h2>Đánh giá & Bình luận</h2>
                            <button className="btn-write-review" onClick={() => setShowReviewForm(!showReviewForm)}>
                                Viết đánh giá
                            </button>
                        </div>

                        {/* Rating Stats */}
                        <div className="rating-stats">
                            <div className="rating-big">
                                <span className="rating-number">{avgRating.toFixed(1)}</span>
                                <div className="rating-stars">{'★'.repeat(Math.round(avgRating))}{'☆'.repeat(5 - Math.round(avgRating))}</div>
                                <span className="rating-count">{totalReviews} đánh giá</span>
                            </div>
                            <div className="rating-bars">
                                {[5, 4, 3, 2, 1].map(star => (
                                    <div key={star} className="rating-bar-row">
                                        <span>★ {star}</span>
                                        <div className="rating-bar">
                                            <div 
                                                className="rating-bar-fill" 
                                                style={{ width: totalReviews > 0 ? `${(ratingStats[star] / totalReviews) * 100}%` : '0%' }}
                                            ></div>
                                        </div>
                                        <span>{ratingStats[star]}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Review Form */}
                        {showReviewForm && (
                            <div className="review-form">
                                <h4>Đánh giá của bạn</h4>
                                <div className="rating-input">
                                    {[1, 2, 3, 4, 5].map(star => (
                                        <span
                                            key={star}
                                            className={star <= reviewData.rating ? 'star active' : 'star'}
                                            onClick={() => setReviewData({ ...reviewData, rating: star })}
                                        >★</span>
                                    ))}
                                </div>
                                <div className="review-tags">
                                    {reviewTags.map(tag => (
                                        <span
                                            key={tag}
                                            className={reviewData.tags.includes(tag) ? 'tag active' : 'tag'}
                                            onClick={() => toggleTag(tag)}
                                        >{tag}</span>
                                    ))}
                                </div>
                                <textarea
                                    placeholder="Chia sẻ trải nghiệm của bạn về món ăn này..."
                                    value={reviewData.comment}
                                    onChange={(e) => setReviewData({ ...reviewData, comment: e.target.value })}
                                />
                                <div className="review-form-actions">
                                    <button onClick={handleSubmitReview}>Gửi đánh giá</button>
                                    <button className="btn-cancel" onClick={() => setShowReviewForm(false)}>Hủy</button>
                                </div>
                            </div>
                        )}

                        {/* Reviews List */}
                        <div className="reviews-list">
                            {reviews.length === 0 ? (
                                <p className="no-reviews">Chưa có đánh giá nào. Hãy là người đầu tiên!</p>
                            ) : (
                                reviews.map((review, index) => {
                                    const userName = review.userId?.name || 'Ẩn danh';
                                    const initial = userName.charAt(0).toUpperCase();
                                    return (
                                    <div key={index} className="review-item">
                                        <div className="review-header">
                                            <div className="reviewer-avatar-initial" style={{ backgroundColor: `hsl(${initial.charCodeAt(0) * 10}, 60%, 50%)` }}>
                                                {initial}
                                            </div>
                                            <div className="reviewer-info">
                                                <span className="reviewer-name">{userName}</span>
                                                <span className="review-date">{new Date(review.createdAt).toLocaleDateString('vi-VN')}</span>
                                            </div>
                                            <div className="review-rating">
                                                {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                                            </div>
                                        </div>
                                        {review.tags?.length > 0 && (
                                            <div className="review-tags-display">
                                                {review.tags.map((tag, i) => (
                                                    <span key={i} className="review-tag">{tag}</span>
                                                ))}
                                            </div>
                                        )}
                                        <p className="review-comment">{review.comment}</p>
                                        {review.isVerified && <span className="verified-badge">✓ Đã mua hàng</span>}
                                    </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>

                {/* Right - Related Foods */}
                <div className="food-detail-right">
                    <h3>Top {food.category}</h3>
                    <p className="related-subtitle">Món được đánh giá cao nhất</p>
                    <div className="related-foods-list">
                        {relatedFoods.map((item, index) => (
                            <a 
                                href={`/food/${item._id}`} 
                                key={item._id} 
                                className={`related-food-item ${item.isCurrent ? 'current' : ''}`}
                            >
                                <span className="rank-number">#{index + 1}</span>
                                <img src={url + "/images/" + item.image} alt={item.name} />
                                <div className="related-food-info">
                                    <h4>{item.name} {item.isCurrent && <span className="current-badge">Đang xem</span>}</h4>
                                    <div className="related-food-rating">
                                        <span className="stars">{'★'.repeat(Math.round(item.avgRating))}</span>
                                        <span>{item.avgRating.toFixed(1)}</span>
                                        <span className="review-count">({item.totalReviews})</span>
                                    </div>
                                    <span className="related-food-price">{item.price}.000 VND</span>
                                </div>
                            </a>
                        ))}
                        {relatedFoods.length === 0 && (
                            <p className="no-related">Không có món cùng loại</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FoodDetail;
