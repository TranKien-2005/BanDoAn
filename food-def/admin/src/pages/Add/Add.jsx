import React, { useState, useEffect } from "react";
import "./Add.css";
import { assets } from "../../assets/assets"; 
import axios from "axios";
import { toast } from "react-toastify"; 

const Add = ({ url }) => {
  const [image, setImage] = useState(false);
  const [data, setData] = useState({
    name: "",
    description: "",
    price: "",
    category: "Salad", 
  });

  useEffect(() => {
    let objectUrl = null;
    if (image) {
      objectUrl = URL.createObjectURL(image);
    }
    
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl); 
      }
    };
  }, [image]);

  const onChangeHandler = (event) => {
    const name = event.target.name;
    const value = event.target.value;
    setData({ ...data, [name]: value });
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();

    if (!image) {
      toast.error("Vui lòng chọn ảnh cho sản phẩm.");
      return;
    }
    
    const formData = new FormData();
    formData.append("name", data.name);
    formData.append("description", data.description);
    formData.append("price", Number(data.price)); 
    formData.append("category", data.category);
    formData.append("image", image);

    try {
      const response = await axios.post(`${url}/api/food/add`, formData);

      if (response.data.success) {
        setData({
          name: "",
          description: "",
          price: "",
          category: "Salad",
        });
        setImage(false);
        toast.success(response.data.message); 
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error("Lỗi khi gửi dữ liệu:", error);
      toast.error("Lỗi kết nối Server.");
    }
  };

  return (
    <div className="add">
      <form className="flex-col" onSubmit={onSubmitHandler}>
        <h2>➕ Thêm Sản Phẩm Mới</h2>
        <div className="add-img-upload flex-col">
          <p>Tải ảnh lên</p>
          <label htmlFor="image">
            <img
              src={image ? URL.createObjectURL(image) : assets.upload_file} 
              alt="Icon tải ảnh lên"
            />
          </label>
          <input
            onChange={(e) => setImage(e.target.files[0])}
            type="file"
            id="image"
            hidden
            required
          />
        </div>
        <div className="add-product-name flex-col">
          <p>Tên sản phẩm</p>
          <input
            onChange={onChangeHandler}
            value={data.name}
            type="text"
            name="name"
            placeholder="Nhập tại đây" 
            required
          />
        </div>
        <div className="add-product-description flex-col">
          <p>Mô tả sản phẩm</p>
          <textarea
            onChange={onChangeHandler}
            value={data.description}
            name="description"
            rows="6"
            placeholder="Viết nội dung tại đây" 
            required
          ></textarea>
        </div>
        <div className="add-category-price">
          <div className="add-category flex-col">
            <p>Danh mục sản phẩm</p>
            <select onChange={onChangeHandler} name="category" value={data.category}>
              <option value="Salad">Salad</option>
              <option value="Cuộn/Rolls">Cuộn/Rolls</option>
              <option value="Tráng miệng">Tráng miệng</option>
              <option value="Sandwich">Sandwich</option>
              <option value="Bánh ngọt">Bánh ngọt</option>
              <option value="Thuần chay">Thuần chay</option>
              <option value="Mì Ý (Pasta)">Mì Ý (Pasta)</option>
              <option value="Mì">Mì</option>
            </select>
          </div>
          <div className="add-price flex-col">
            <p>Giá sản phẩm</p>
            <input
              onChange={onChangeHandler}
              value={data.price}
              type="Number"
              name="price"
              placeholder="20.000 VND"
              required
            />
          </div>
        </div>
        <button type="submit" className="add-btn">
          THÊM SẢN PHẨM
        </button>
      </form>
    </div>
  );
};

export default Add;