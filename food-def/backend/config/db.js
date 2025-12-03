import mongoose from "mongoose";

export const connectDB = async () => {
    await mongoose.connect('mongodb+srv://2324802010326_db_user:0353069285@cluster0.kw8yjco.mongodb.net/food-def').then(()=>console.log("DB Connected"));
}