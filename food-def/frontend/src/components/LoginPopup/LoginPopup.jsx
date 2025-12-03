import React, { useContext, useState } from 'react'
import './LoginPopup.css'
import { assets } from '../../assets/assets'
import { StoreContext } from '../../context/StoreContext';
import axios from "axios";
import { GoogleLogin } from '@react-oauth/google';

const LoginPopup = ({ setShowLogin }) => {

    const {url, setToken} = useContext(StoreContext)
    const [currState, setCurrState] = useState("Đăng nhập"); 
    const [data, setData] = useState({
        name: "",
        email: "",
        password: ""
    })

    const onChangeHandler = (event) => {
        const name = event.target.name;
        const value = event.target.value;
        setData({ ...data, [name]: value });
    }

    const onLogin = async (event) => {
    event.preventDefault()
    let newUrl = url;
    if (currState==="Đăng nhập") {
        newUrl += "/api/user/login"
    }
    else {
        newUrl += "/api/user/register"
    }

    const response = await axios.post(newUrl, data);
    if (response.data.success) {
        setToken(response.data.token);
        localStorage.setItem("token", response.data.token);
        setShowLogin(false);
    }
    else {
        alert(response.data.message);
    }
}

const handleGoogleSuccess = async (credentialResponse) => {
    try {
        const response = await axios.post(url + "/api/user/google", {
            credential: credentialResponse.credential
        });
        if (response.data.success) {
            setToken(response.data.token);
            localStorage.setItem("token", response.data.token);
            setShowLogin(false);
        } else {
            alert(response.data.message);
        }
    } catch (error) {
        console.log("Google login error:", error);
        alert("Đăng nhập Google thất bại");
    }
}

const handleGoogleError = () => {
    alert("Đăng nhập Google thất bại");
}

    return (
        <div className="login-popup">
            <form onSubmit={onLogin} className="login-popup-container">
                <div className="login-popup-title">
                    <h2>{currState}</h2> 
                    <img onClick={() => setShowLogin(false)} src={assets.cross_icon} alt="Đóng" />
                </div>
                <div className="login-popup-inputs">
                    {currState === "Đăng nhập" ? <></> : <input name='name' onChange={onChangeHandler} value={data.name} type="text" placeholder="Tên của bạn" required />}

                    <input name='email' onChange={onChangeHandler} value={data.email} type="email" placeholder="Email của bạn" required />
                    <input name='password' onChange={onChangeHandler} value={data.password} type="password" placeholder="Mật khẩu" required />
                </div>
                <button type='submit' >{currState === "Đăng ký" ? "Tạo tài khoản" : "Đăng nhập"}</button>
                
                <div className="login-divider">
                    <span>hoặc</span>
                </div>
                
                <div className="google-login-wrapper">
                    <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={handleGoogleError}
                        text={currState === "Đăng ký" ? "signup_with" : "signin_with"}
                        shape="rectangular"
                        width="100%"
                    />
                </div>
                
                <div className="login-popup-condition">
                    <input type="checkbox" required />
                    <p>Bằng việc tiếp tục, tôi đồng ý với các điều khoản sử dụng & chính sách bảo mật.</p>
                </div>
                {
                    currState === "Đăng nhập"
                        ? <p>Chưa có tài khoản? <span onClick={() => setCurrState("Đăng ký")}>Đăng ký tại đây</span></p>
                        : <p>Đã có tài khoản? <span onClick={() => setCurrState("Đăng nhập")}>Đăng nhập tại đây</span></p>
                }
            </form>
        </div>
    )
}

export default LoginPopup