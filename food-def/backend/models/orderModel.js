import mongoose from "mongoose"

const orderSchema = new mongoose.Schema({
    orderCode: {type:String, unique:true},
    userId: {type:String,required:true},
    items: {type:Array,required:true},
    amount:{type:Number,required:true},
    address:{type:Object,required:true},
    status:{type:String,default:"Đang xử lý"},
    date:{type:Date,default:Date.now()},
    payment:{type:Boolean,default:false},
    isCancelled: {type:Boolean,default:false},
    cancelReason: {type:String},
    cancelledAt: {type:Date},
    cancelledBy: {type:String} // 'user' hoặc 'admin'
})

// Tự động tạo mã đơn hàng trước khi lưu
orderSchema.pre('save', async function(next) {
    if (!this.orderCode) {
        const date = new Date();
        const dateStr = date.toISOString().slice(2,10).replace(/-/g,'');
        const count = await mongoose.model('order').countDocuments();
        this.orderCode = `DH${dateStr}${String(count + 1).padStart(4, '0')}`;
    }
    next();
});

const orderModel = mongoose.models.order || mongoose.model("order",orderSchema)

export default orderModel;