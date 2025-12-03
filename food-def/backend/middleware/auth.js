import jwt from "jsonwebtoken";

const authMiddleware = async (req, res, next) => {
    const { token } = req.headers;

    if (!token) {
        return res.json({ success: false, message: "Chưa đăng nhập, vui lòng đăng nhập lại" });
    }

    try {
        let tokenValue = token; 
        if (token.startsWith('Bearer ')) {
            tokenValue = token.slice(7); 
        }
        const token_decode = jwt.verify(tokenValue, process.env.JWT_SECRET);
        
        if (!req.body) req.body = {};
        req.body.userId = token_decode.id;
        next();
    } catch (error) {
        console.log("JWT Error:", error.message); 
        res.json({ success: false, message: "Lỗi xác thực, vui lòng đăng nhập lại" });
    }
}

export default authMiddleware;