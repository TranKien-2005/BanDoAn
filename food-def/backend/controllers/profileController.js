/**
 * PROFILE CONTROLLER - Quản lý hồ sơ người dùng
 * Xử lý: cập nhật thông tin, quản lý địa chỉ, sở thích
 */

import userModel from "../models/userModel.js";

// Lấy thông tin profile
const getProfile = async (req, res) => {
    try {
        const user = await userModel.findById(req.body.userId).select('-password');
        if (!user) {
            return res.json({ success: false, message: "Không tìm thấy người dùng" });
        }
        res.json({ success: true, data: user });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi lấy thông tin" });
    }
};

// Cập nhật thông tin cơ bản
const updateProfile = async (req, res) => {
    try {
        const { name, phone, preferences } = req.body;
        const updateData = {};
        
        if (name) updateData.name = name;
        if (phone) updateData.phone = phone;
        if (preferences) updateData.preferences = preferences;
        updateData.updatedAt = Date.now();
        
        const user = await userModel.findByIdAndUpdate(
            req.body.userId,
            updateData,
            { new: true }
        ).select('-password');
        
        res.json({ success: true, message: "Cập nhật thành công", data: user });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi cập nhật" });
    }
};

// Thêm địa chỉ mới
const addAddress = async (req, res) => {
    try {
        const { label, fullName, phone, street, city, state, zipcode, country, isDefault } = req.body;
        
        const user = await userModel.findById(req.body.userId);
        if (!user) {
            return res.json({ success: false, message: "Không tìm thấy người dùng" });
        }
        
        // Nếu là địa chỉ mặc định, bỏ mặc định của các địa chỉ khác
        if (isDefault) {
            user.addresses.forEach(addr => addr.isDefault = false);
        }
        
        user.addresses.push({ label, fullName, phone, street, city, state, zipcode, country, isDefault });
        await user.save();
        
        res.json({ success: true, message: "Thêm địa chỉ thành công", data: user.addresses });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi thêm địa chỉ" });
    }
};

// Cập nhật địa chỉ
const updateAddress = async (req, res) => {
    try {
        const { addressId, ...addressData } = req.body;
        
        const user = await userModel.findById(req.body.userId);
        if (!user) {
            return res.json({ success: false, message: "Không tìm thấy người dùng" });
        }
        
        const address = user.addresses.id(addressId);
        if (!address) {
            return res.json({ success: false, message: "Không tìm thấy địa chỉ" });
        }
        
        // Nếu set làm mặc định
        if (addressData.isDefault) {
            user.addresses.forEach(addr => addr.isDefault = false);
        }
        
        Object.assign(address, addressData);
        await user.save();
        
        res.json({ success: true, message: "Cập nhật địa chỉ thành công", data: user.addresses });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi cập nhật địa chỉ" });
    }
};

// Xóa địa chỉ
const deleteAddress = async (req, res) => {
    try {
        const { addressId } = req.body;
        
        const user = await userModel.findById(req.body.userId);
        if (!user) {
            return res.json({ success: false, message: "Không tìm thấy người dùng" });
        }
        
        const address = user.addresses.id(addressId);
        if (!address) {
            return res.json({ success: false, message: "Không tìm thấy địa chỉ" });
        }
        
        // Không cho xóa địa chỉ mặc định nếu còn địa chỉ khác
        if (address.isDefault && user.addresses.length > 1) {
            return res.json({ success: false, message: "Không thể xóa địa chỉ mặc định. Vui lòng chọn địa chỉ mặc định khác trước." });
        }
        
        user.addresses.pull(addressId);
        await user.save();
        
        res.json({ success: true, message: "Xóa địa chỉ thành công", data: user.addresses });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi xóa địa chỉ" });
    }
};

// Thêm/Xóa món yêu thích
const toggleFavorite = async (req, res) => {
    try {
        const { foodId } = req.body;
        
        const user = await userModel.findById(req.body.userId);
        if (!user) {
            return res.json({ success: false, message: "Không tìm thấy người dùng" });
        }
        
        const index = user.favorites.indexOf(foodId);
        if (index > -1) {
            user.favorites.splice(index, 1);
            await user.save();
            res.json({ success: true, message: "Đã xóa khỏi yêu thích", isFavorite: false });
        } else {
            user.favorites.push(foodId);
            await user.save();
            res.json({ success: true, message: "Đã thêm vào yêu thích", isFavorite: true });
        }
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi" });
    }
};

// Lấy danh sách yêu thích
const getFavorites = async (req, res) => {
    try {
        const user = await userModel.findById(req.body.userId).populate('favorites');
        if (!user) {
            return res.json({ success: false, message: "Không tìm thấy người dùng" });
        }
        res.json({ success: true, data: user.favorites });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi lấy danh sách yêu thích" });
    }
};

export { getProfile, updateProfile, addAddress, updateAddress, deleteAddress, toggleFavorite, getFavorites };
