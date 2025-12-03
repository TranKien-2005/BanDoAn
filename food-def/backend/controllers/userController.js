import userModel from "../models/userModel.js";
import jwt from "jsonwebtoken"
import bcrypt from "bcrypt"
import validator from "validator"
import { OAuth2Client } from "google-auth-library"

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Function to create a JWT
const createToken = (id) => {
    // Note: process.env.JWT_SECRET is accessed here. Ensure it's set in your .env file.
    return jwt.sign({id}, process.env.JWT_SECRET, {expiresIn:"1d"}) 
}

// 🔐 login user
const loginUser = async (req, res) => {
    const {email, password} = req.body;
    try {
        const user = await userModel.findOne({email});

        // 1. Kiểm tra user tồn tại
        if (!user) {
            return res.json({success:false, message:"Tài khoản không tồn tại"})
        }

        // 2. So sánh mật khẩu
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.json({success:false, message:"Sai mật khẩu"})
        }

        // 3. Tạo token và gửi response
        const token = createToken(user._id);
        res.json({success:true, token});

    } catch (error) {
        console.log(error);
        res.json({success:false, message:"Lỗi đăng nhập"})
    }
}

// ✍️ register user
const registerUser = async (req,res) => {
    // **MISSING: Extract data from request body**
    const {name, email, password} = req.body; 

    try {
        // Kiểm tra user đã tồn tại chưa
        const exists = await userModel.findOne({email});
        if (exists) {
            return res.json({success:false, message:"Tài khoản đã tồn tại"})
        }

        // Kiểm tra định dạng email và mật khẩu mạnh
        if (!validator.isEmail(email)) {
            return res.json({success:false, message:"Vui lòng nhập email hợp lệ"})
        }
        if (password.length<8) {
            return res.json({success:false, message:"Mật khẩu phải có ít nhất 8 ký tự"})
        }

        // Hashing password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user object
        const newUser = new userModel({
            name:name,
            email:email,
            password:hashedPassword
        })

        // Save user to database
        const user = await newUser.save();
        
        // Generate token
        const token = createToken(user._id);
        res.json({success:true, token});
        
    } catch (error) {
        console.log(error);
        res.json({success:false, message:"Lỗi đăng ký"})
    }
}

// 🔐 Google login
const googleLogin = async (req, res) => {
    const { credential } = req.body;
    
    try {
        // Verify Google token
        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });
        
        const payload = ticket.getPayload();
        const { sub: googleId, email, name, picture } = payload;
        
        // Check if user exists
        let user = await userModel.findOne({ email });
        
        if (user) {
            // Update googleId if not set
            if (!user.googleId) {
                user.googleId = googleId;
                user.avatar = picture;
                await user.save();
            }
        } else {
            // Create new user
            user = new userModel({
                name,
                email,
                googleId,
                avatar: picture,
                cartData: {}
            });
            await user.save();
        }
        
        const token = createToken(user._id);
        res.json({ success: true, token });
        
    } catch (error) {
        console.log("Google login error:", error);
        res.json({ success: false, message: "Đăng nhập Google thất bại" });
    }
}

export {loginUser, registerUser, googleLogin}