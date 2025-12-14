/**
 * FOOD MODEL - Schema món ăn
 * Lưu trữ: mã món, tên, mô tả, giá, hình ảnh, danh mục
 */

import mongoose from "mongoose";

const foodSchema = new mongoose.Schema({
    foodCode: {type:String, unique:true},
    name: {type:String,required:true},
    description: {type:String,required:true},
    price:{type:Number,required:true},
    image:{type:String,required:true},
    category:{type:String,required:true}
})

// Tự động tạo mã món ăn trước khi lưu
foodSchema.pre('save', async function(next) {
    if (!this.foodCode) {
        const categoryMap = {
            'Salad': 'SL',
            'Rolls': 'RL', 
            'Deserts': 'DS',
            'Sandwich': 'SW',
            'Cake': 'CK',
            'Pure Veg': 'PV',
            'Pasta': 'PS',
            'Noodles': 'ND'
        };
        const prefix = categoryMap[this.category] || 'MA';
        const count = await mongoose.model('food').countDocuments({ category: this.category });
        this.foodCode = `${prefix}${String(count + 1).padStart(3, '0')}`;
    }
    next();
});

const foodModel = mongoose.models.food || mongoose.model("food",foodSchema)

export default foodModel;