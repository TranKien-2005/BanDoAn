/**
 * STORE CONTEXT - Quản lý state toàn cục
 * Chứa: giỏ hàng, danh sách món ăn, token đăng nhập
 */

import { createContext, useEffect, useState } from "react";
import axios from "axios";

// Tạo context để chia sẻ state giữa các component
export const StoreContext = createContext(null);

const StoreContextProvider = (props) => {
    // === STATE ===
    const [cartItems, setCartItems] = useState({});      // Giỏ hàng: { foodId: số lượng }
    const [token, setToken] = useState("");              // Token đăng nhập
    const [food_list, setFoodList] = useState([]);       // Danh sách món ăn
    const [showLogin, setShowLogin] = useState(false);   // Hiển thị popup đăng nhập
    
    const url = "http://localhost:4000";                 // URL backend API

    // === GIỎI HÀNG ===
    
    /**
     * Thêm món vào giỏ hàng
     * - Nếu chưa có: thêm với số lượng 1
     * - Nếu đã có: tăng số lượng lên 1
     */
    const addToCart = async (itemId) => {
        if (!cartItems[itemId]) {
            setCartItems((prev) => ({ ...prev, [itemId]: 1 }));
        } else {
            setCartItems((prev) => ({ ...prev, [itemId]: prev[itemId] + 1 }));
        }
        // Đồng bộ với server nếu đã đăng nhập
        if (token) {
            await axios.post(url + "/api/cart/add", { itemId }, { headers: { token } });
        }
    };

    /**
     * Xóa/giảm món trong giỏ hàng
     * - Nếu số lượng > 1: giảm đi 1
     * - Nếu số lượng = 1: xóa khỏi giỏ
     */
    const removeFromCart = async (itemId) => {
        setCartItems((prev) => {
            const newCart = { ...prev };
            if (newCart[itemId] > 1) {
                newCart[itemId] = newCart[itemId] - 1;
            } else {
                delete newCart[itemId];
            }
            return newCart;
        });
        // Đồng bộ với server
        if (token) {
            await axios.post(url + "/api/cart/remove", { itemId }, { headers: { token } });
        }
    };

    /**
     * Tính tổng tiền giỏ hàng
     */
    const getTotalCartAmount = () => {
        let totalAmount = 0;
        if (!cartItems) return 0;
        
        for (const item in cartItems) {
            if (cartItems[item] > 0) {
                // Tìm thông tin món ăn để lấy giá
                let itemInfo = food_list.find((product) => product._id === item);
                if (itemInfo) {
                    totalAmount += itemInfo.price * cartItems[item];
                }
            }
        }
        return totalAmount;
    };

    /**
     * Đếm tổng số món trong giỏ
     */
    const getCartItemCount = () => {
        let count = 0;
        if (!cartItems) return 0;
        
        for (const item in cartItems) {
            if (cartItems[item] > 0) {
                count += cartItems[item];
            }
        }
        return count;
    };

    // === TẢI DỮ LIỆU ===
    
    /**
     * Lấy danh sách món ăn từ server
     */
    const fetchFoodList = async () => {
        try {
            const response = await axios.get(url + "/api/food/list");
            setFoodList(response.data.data || []);
        } catch (error) {
            console.log("Lỗi tải danh sách món:", error);
            setFoodList([]);
        }
    };

    /**
     * Tải giỏ hàng từ server (khi đăng nhập)
     */
    const loadCartData = async (token) => {
        try {
            const response = await axios.post(url + "/api/cart/get", {}, { headers: { token } });
            setCartItems(response.data.cartData || {});
        } catch (error) {
            console.log("Lỗi tải giỏ hàng:", error);
            setCartItems({});
        }
    };

    // === KHỞI TẠO ===
    
    /**
     * Tải dữ liệu khi app khởi động
     * - Lấy danh sách món ăn
     * - Khôi phục đăng nhập từ localStorage
     * - Tải giỏ hàng nếu đã đăng nhập
     */
    useEffect(() => {
        async function loadData() {
            await fetchFoodList();
            
            // Khôi phục token từ localStorage
            if (localStorage.getItem("token")) {
                setToken(localStorage.getItem("token"));
                await loadCartData(localStorage.getItem("token"));
            }
        }
        loadData();
    }, []);

    // === CONTEXT VALUE ===
    // Các giá trị và hàm được chia sẻ cho toàn app
    const contextValue = {
        food_list,          // Danh sách món ăn
        cartItems,          // Giỏ hàng
        setCartItems,       // Cập nhật giỏ hàng
        addToCart,          // Thêm vào giỏ
        removeFromCart,     // Xóa khỏi giỏ
        getTotalCartAmount, // Tổng tiền
        getCartItemCount,   // Số món trong giỏ
        url,                // URL API
        token,              // Token đăng nhập
        setToken,           // Cập nhật token
        showLogin,          // Hiện popup login
        setShowLogin,       // Bật/tắt popup login
        loadCartData        // Tải lại giỏ hàng
    };

    return (
        <StoreContext.Provider value={contextValue}>
            {props.children}
        </StoreContext.Provider>
    );
};

export default StoreContextProvider;
