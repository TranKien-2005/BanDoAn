/**
 * APP.JSX - Component chính của frontend
 * Quản lý: routing, popup đăng nhập, layout chung
 * Hiển thị: navbar, footer, chatbox, các trang
 */

import React, { useContext } from 'react'
import Navbar from './components/Navbar/Navbar'
import { Route, Routes } from 'react-router-dom'
import Home from './pages/Home/Home'
import Cart from './pages/Cart/Cart'
import PlaceOrder from './pages/PlaceOrder/PlaceOrder'
import Footer from './components/Footer/Footer'
import LoginPopup from './components/LoginPopup/LoginPopup'
import Verify from './pages/Verify/Verify'
import MyOrders from './pages/MyOrders/MyOrders'
import Profile from './pages/Profile/Profile'
import FoodDetail from './pages/FoodDetail/FoodDetail'
import OrderDetail from './pages/OrderDetail/OrderDetail'
import PaymentSuccess from './pages/PaymentSuccess/PaymentSuccess'
import ChatBox from './components/ChatBox/ChatBox'
import { StoreContext } from './context/StoreContext'


const App = () => {

  const { showLogin, setShowLogin } = useContext(StoreContext);

  return (
    <>
    {showLogin?<LoginPopup setShowLogin={setShowLogin}/>:<></>}
      <div className='app'>
        <Navbar setShowLogin={setShowLogin}/>
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/cart' element={<Cart />} />
          <Route path='/order' element={<PlaceOrder />} />
          <Route path='/verify' element={<Verify />} />
          <Route path='/payment-success' element={<PaymentSuccess />} />
          <Route path='/myorders' element={<MyOrders/>} />
          <Route path='/profile' element={<Profile/>} />
          <Route path='/food/:id' element={<FoodDetail/>} />
          <Route path='/order-detail/:orderId' element={<OrderDetail/>} />
        </Routes>
      </div>
      <Footer />
      <ChatBox />
    </>
  )
}

export default App
