import foodModel from "../models/foodModel.js";
import fs from 'fs'

const addFood = async (req,res) => {
    if (!req.file) {
        return res.json({success: false, message: "Không tìm thấy file ảnh"})
    }

    let image_filename = `${req.file.filename}`;

    const food = new foodModel({
        name:req.body.name,
        description:req.body.description,
        price:req.body.price,
        category:req.body.category,
        image:image_filename
    })
    try {
        await food.save();
        res.json({success:true,message:"Thêm món ăn thành công"})
    } catch (error) {
        console.log(error)
        res.json({success:false,message:"Lỗi khi thêm món ăn"})
    }
}

const listFood = async (req,res) => {
    try {
        const foods = await foodModel.find({});
        res.json({success:true,data:foods})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Lỗi khi tải danh sách món ăn"})
    }
}

const removeFood = async (req,res) => {
    try {
        const food = await foodModel.findById(req.body.id)
        if (!food) {
            return res.json({success:false, message: "Không tìm thấy món ăn để xóa"})
        }
        fs.unlink(`uploads/${food.image}`,(err)=>{
            if (err) {
                console.log("Lỗi khi xóa file ảnh:", err.message);
            }
        })

        await foodModel.findByIdAndDelete(req.body.id)
        
        res.json({success:true,message:"Xóa món ăn thành công"})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Lỗi Server hoặc ID không hợp lệ"})
    }
}

// Cập nhật mã cho các món ăn chưa có mã
const updateFoodCodes = async (req, res) => {
    try {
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

        const foods = await foodModel.find({ foodCode: { $exists: false } });
        
        for (const food of foods) {
            const prefix = categoryMap[food.category] || 'MA';
            const count = await foodModel.countDocuments({ 
                category: food.category,
                foodCode: { $exists: true }
            });
            food.foodCode = `${prefix}${String(count + 1).padStart(3, '0')}`;
            await food.save();
        }

        res.json({ success: true, message: `Đã cập nhật mã cho ${foods.length} món ăn` });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi cập nhật mã món ăn" });
    }
}

export {addFood,listFood,removeFood,updateFoodCodes}