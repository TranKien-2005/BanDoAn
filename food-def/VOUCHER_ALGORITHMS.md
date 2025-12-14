# 🎁 THUẬT TOÁN HỆ THỐNG VOUCHER

## 📋 MỤC LỤC
1. [Tổng Quan](#tổng-quan)
2. [Thuật Toán Validate Voucher](#thuật-toán-validate-voucher)
3. [Thuật Toán Tính Giảm Giá](#thuật-toán-tính-giảm-giá)
4. [Thuật Toán Tạo Mã Voucher](#thuật-toán-tạo-mã-voucher)
5. [Thuật Toán Kiểm Tra Điều Kiện](#thuật-toán-kiểm-tra-điều-kiện)
6. [Thuật Toán Sử Dụng Voucher](#thuật-toán-sử-dụng-voucher)
7. [Ví Dụ Thực Tế](#ví-dụ-thực-tế)

---

## 🎯 TỔNG QUAN

### Các Loại Voucher
1. **Percent (%)**: Giảm theo phần trăm
2. **Fixed**: Giảm số tiền cố định
3. **Freeship**: Miễn phí giao hàng

### Luồng Hoạt Động
```
User nhập mã voucher
    ↓
Validate voucher (kiểm tra điều kiện)
    ↓
Tính số tiền giảm
    ↓
Áp dụng vào đơn hàng
    ↓
Thanh toán
    ↓
Tăng usedCount
```

---

## 🔍 THUẬT TOÁN 1: VALIDATE VOUCHER

### Mục Đích
Kiểm tra mã voucher có hợp lệ và đủ điều kiện sử dụng không.

### Input
- `code`: Mã voucher (string)
- `orderAmount`: Tổng tiền đơn hàng (number)

### Output
- `success`: true/false
- `message`: Thông báo lỗi (nếu có)
- `data`: Thông tin voucher (nếu hợp lệ)

### Thuật Toán

```javascript
async function validateVoucher(code, orderAmount) {
  // BƯỚC 1: Chuẩn hóa mã voucher
  const normalizedCode = code.trim().toUpperCase();
  
  // BƯỚC 2: Tìm voucher trong database
  const voucher = await voucherModel.findOne({ 
    code: normalizedCode,
    isActive: true 
  });
  
  // BƯỚC 3: Kiểm tra voucher có tồn tại không
  if (!voucher) {
    return {
      success: false,
      message: "Mã voucher không hợp lệ"
    };
  }
  
  // BƯỚC 4: Kiểm tra thời gian bắt đầu
  const now = new Date();
  if (voucher.startDate > now) {
    return {
      success: false,
      message: "Mã voucher chưa có hiệu lực"
    };
  }
  
  // BƯỚC 5: Kiểm tra thời gian hết hạn
  if (voucher.endDate && voucher.endDate < now) {
    return {
      success: false,
      message: "Mã voucher đã hết hạn"
    };
  }
  
  // BƯỚC 6: Kiểm tra số lượt sử dụng
  if (voucher.usageLimit > 0 && voucher.usedCount >= voucher.usageLimit) {
    return {
      success: false,
      message: "Mã voucher đã hết lượt sử dụng"
    };
  }
  
  // BƯỚC 7: Kiểm tra đơn hàng tối thiểu
  if (orderAmount < voucher.minOrder) {
    return {
      success: false,
      message: `Đơn hàng tối thiểu ${voucher.minOrder}k để sử dụng mã này`
    };
  }
  
  // BƯỚC 8: Tính số tiền giảm
  const discount = calculateDiscount(voucher, orderAmount);
  
  // BƯỚC 9: Trả về kết quả hợp lệ
  return {
    success: true,
    data: {
      ...voucher.toObject(),
      discount
    }
  };
}
```

### Độ Phức Tạp
- **Time Complexity**: O(1) - Truy vấn database với index
- **Space Complexity**: O(1) - Chỉ lưu voucher object

---

## 💰 THUẬT TOÁN 2: TÍNH GIẢM GIÁ

### Mục Đích
Tính số tiền được giảm dựa trên loại voucher và giá trị đơn hàng.

### Input
- `voucher`: Object voucher
- `orderAmount`: Tổng tiền đơn hàng

### Output
- `discount`: Số tiền được giảm

### Thuật Toán

```javascript
function calculateDiscount(voucher, orderAmount) {
  let discount = 0;
  
  // CASE 1: Voucher giảm theo phần trăm (%)
  if (voucher.type === 'percent') {
    // Bước 1: Tính giảm giá = orderAmount * (value / 100)
    discount = Math.floor(orderAmount * voucher.value / 100);
    
    // Bước 2: Kiểm tra giảm tối đa
    if (voucher.maxDiscount && discount > voucher.maxDiscount) {
      discount = voucher.maxDiscount;
    }
  }
  
  // CASE 2: Voucher giảm số tiền cố định
  else if (voucher.type === 'fixed') {
    discount = voucher.value;
    
    // Đảm bảo không giảm quá tổng đơn hàng
    if (discount > orderAmount) {
      discount = orderAmount;
    }
  }
  
  // CASE 3: Voucher miễn phí ship
  else if (voucher.type === 'freeship') {
    discount = 0; // Không giảm tiền món, chỉ giảm phí ship
  }
  
  return discount;
}
```

### Ví Dụ Chi Tiết

#### Ví Dụ 1: Voucher Percent
```javascript
// Input
voucher = {
  type: 'percent',
  value: 10,           // Giảm 10%
  maxDiscount: 50      // Giảm tối đa 50k
}
orderAmount = 600;     // Đơn hàng 600k

// Tính toán
discount = 600 * 10 / 100 = 60k
// Kiểm tra max
60k > 50k → discount = 50k

// Output: 50k
```

#### Ví Dụ 2: Voucher Fixed
```javascript
// Input
voucher = {
  type: 'fixed',
  value: 30            // Giảm 30k
}
orderAmount = 150;     // Đơn hàng 150k

// Tính toán
discount = 30k

// Output: 30k
```

#### Ví Dụ 3: Voucher Freeship
```javascript
// Input
voucher = {
  type: 'freeship'
}
orderAmount = 200;
deliveryFee = 20;      // Phí ship 20k

// Tính toán
discount = 0           // Không giảm tiền món
deliveryFee = 0        // Miễn phí ship

// Output: 0 (nhưng deliveryFee = 0)
```

### Độ Phức Tạp
- **Time Complexity**: O(1) - Chỉ có phép tính số học
- **Space Complexity**: O(1)

---

## 🔤 THUẬT TOÁN 3: TẠO MÃ VOUCHER

### Mục Đích
Tạo mã voucher unique và dễ nhớ.

### Thuật Toán Tự Động

```javascript
function generateVoucherCode(prefix = 'FOOD') {
  // BƯỚC 1: Tạo timestamp
  const timestamp = Date.now().toString(36).toUpperCase();
  
  // BƯỚC 2: Tạo random string
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  
  // BƯỚC 3: Kết hợp
  const code = `${prefix}${random}${timestamp.slice(-4)}`;
  
  return code;
}

// Ví dụ output: FOOD8X2LA9B3
```

### Thuật Toán Kiểm Tra Trùng

```javascript
async function createUniqueVoucherCode(prefix = 'FOOD') {
  let code;
  let attempts = 0;
  const maxAttempts = 10;
  
  // BƯỚC 1: Thử tạo mã unique
  while (attempts < maxAttempts) {
    // Tạo mã mới
    code = generateVoucherCode(prefix);
    
    // Kiểm tra đã tồn tại chưa
    const existing = await voucherModel.findOne({ code });
    
    // Nếu chưa tồn tại → return
    if (!existing) {
      return code;
    }
    
    attempts++;
  }
  
  // BƯỚC 2: Nếu thất bại sau 10 lần → throw error
  throw new Error('Không thể tạo mã unique');
}
```

### Độ Phức Tạp
- **Time Complexity**: O(n) - n là số lần thử (trung bình O(1))
- **Space Complexity**: O(1)

---

## ✅ THUẬT TOÁN 4: KIỂM TRA ĐIỀU KIỆN

### Mục Đích
Kiểm tra tất cả điều kiện để voucher có thể sử dụng.

### Thuật Toán Decision Tree

```
                    Nhập mã voucher
                           ↓
                    ┌──────────────┐
                    │ Mã có tồn tại?│
                    └──────┬───────┘
                           │
                    ┌──────┴──────┐
                    │             │
                   NO            YES
                    │             │
                    ↓             ↓
              [Lỗi: Mã        ┌──────────────┐
               không          │ isActive = ? │
               hợp lệ]        └──────┬───────┘
                                     │
                              ┌──────┴──────┐
                              │             │
                            false          true
                              │             │
                              ↓             ↓
                        [Lỗi: Mã      ┌──────────────┐
                         đã vô        │ startDate ≤  │
                         hiệu hóa]    │    now?      │
                                      └──────┬───────┘
                                             │
                                      ┌──────┴──────┐
                                      │             │
                                     NO            YES
                                      │             │
                                      ↓             ↓
                                [Lỗi: Chưa    ┌──────────────┐
                                 có hiệu      │ endDate ≥    │
                                 lực]         │    now?      │
                                              └──────┬───────┘
                                                     │
                                              ┌──────┴──────┐
                                              │             │
                                             NO            YES
                                              │             │
                                              ↓             ↓
                                        [Lỗi: Đã      ┌──────────────┐
                                         hết hạn]     │ usedCount <  │
                                                      │ usageLimit?  │
                                                      └──────┬───────┘
                                                             │
                                                      ┌──────┴──────┐
                                                      │             │
                                                     NO            YES
                                                      │             │
                                                      ↓             ↓
                                                [Lỗi: Hết     ┌──────────────┐
                                                 lượt dùng]   │ orderAmount  │
                                                              │ ≥ minOrder?  │
                                                              └──────┬───────┘
                                                                     │
                                                              ┌──────┴──────┐
                                                              │             │
                                                             NO            YES
                                                              │             │
                                                              ↓             ↓
                                                        [Lỗi: Đơn     [✓ Hợp lệ]
                                                         chưa đủ]
```

### Code Implementation

```javascript
function checkVoucherConditions(voucher, orderAmount) {
  const now = new Date();
  
  // Điều kiện 1: Active
  if (!voucher.isActive) {
    return { valid: false, reason: 'inactive' };
  }
  
  // Điều kiện 2: Start date
  if (voucher.startDate > now) {
    return { valid: false, reason: 'not_started' };
  }
  
  // Điều kiện 3: End date
  if (voucher.endDate && voucher.endDate < now) {
    return { valid: false, reason: 'expired' };
  }
  
  // Điều kiện 4: Usage limit
  if (voucher.usageLimit > 0 && voucher.usedCount >= voucher.usageLimit) {
    return { valid: false, reason: 'limit_reached' };
  }
  
  // Điều kiện 5: Min order
  if (orderAmount < voucher.minOrder) {
    return { valid: false, reason: 'min_order_not_met' };
  }
  
  // Tất cả điều kiện đều thỏa mãn
  return { valid: true };
}
```

### Độ Phức Tạp
- **Time Complexity**: O(1) - Kiểm tra tuần tự
- **Space Complexity**: O(1)

---

## 🔄 THUẬT TOÁN 5: SỬ DỤNG VOUCHER

### Mục Đích
Cập nhật số lượt sử dụng khi voucher được áp dụng thành công.

### Thuật Toán Atomic Update

```javascript
async function useVoucher(code) {
  // BƯỚC 1: Chuẩn hóa mã
  const normalizedCode = code.trim().toUpperCase();
  
  // BƯỚC 2: Atomic increment (thread-safe)
  const result = await voucherModel.findOneAndUpdate(
    { 
      code: normalizedCode,
      // Điều kiện: Đảm bảo chưa vượt quá limit
      $or: [
        { usageLimit: 0 },  // Unlimited
        { $expr: { $lt: ['$usedCount', '$usageLimit'] } }
      ]
    },
    { 
      $inc: { usedCount: 1 }  // Tăng 1
    },
    { 
      new: true  // Trả về document sau khi update
    }
  );
  
  // BƯỚC 3: Kiểm tra kết quả
  if (!result) {
    return {
      success: false,
      message: "Voucher đã hết lượt hoặc không tồn tại"
    };
  }
  
  return {
    success: true,
    data: result
  };
}
```

### Tại Sao Dùng Atomic Update?

**Vấn đề Race Condition**:
```
User A và User B cùng dùng voucher (usageLimit = 100, usedCount = 99)

Không dùng atomic:
1. User A đọc: usedCount = 99 ✓
2. User B đọc: usedCount = 99 ✓
3. User A update: usedCount = 100 ✓
4. User B update: usedCount = 100 ✓
→ Kết quả: 2 người dùng nhưng chỉ tăng 1 lần!

Dùng atomic ($inc):
1. User A: findOneAndUpdate → usedCount = 100 ✓
2. User B: findOneAndUpdate → Fail (điều kiện không thỏa) ✗
→ Kết quả: Chỉ 1 người dùng được!
```

### Độ Phức Tạp
- **Time Complexity**: O(1) - Atomic operation
- **Space Complexity**: O(1)

---

## 🧮 THUẬT TOÁN 6: TÍNH TỔNG ĐỐN HÀNG

### Mục Đích
Tính tổng tiền cuối cùng sau khi áp dụng voucher.

### Thuật Toán

```javascript
function calculateFinalTotal(subtotal, voucher, baseDeliveryFee) {
  // BƯỚC 1: Tính giảm giá từ voucher
  const discount = voucher ? calculateDiscount(voucher, subtotal) : 0;
  
  // BƯỚC 2: Tính phí giao hàng
  let deliveryFee = baseDeliveryFee;
  if (voucher?.type === 'freeship') {
    deliveryFee = 0;  // Miễn phí ship
  }
  
  // BƯỚC 3: Tính tổng cuối
  const total = subtotal - discount + deliveryFee;
  
  // BƯỚC 4: Đảm bảo không âm
  return Math.max(total, 0);
}
```

### Ví Dụ Tính Toán

```javascript
// Ví dụ 1: Voucher percent
subtotal = 200k
voucher = { type: 'percent', value: 10, maxDiscount: 50 }
baseDeliveryFee = 20k

discount = 200 * 10 / 100 = 20k
deliveryFee = 20k
total = 200 - 20 + 20 = 200k

// Ví dụ 2: Voucher freeship
subtotal = 150k
voucher = { type: 'freeship' }
baseDeliveryFee = 20k

discount = 0
deliveryFee = 0 (freeship)
total = 150 - 0 + 0 = 150k

// Ví dụ 3: Voucher fixed
subtotal = 100k
voucher = { type: 'fixed', value: 30 }
baseDeliveryFee = 20k

discount = 30k
deliveryFee = 20k
total = 100 - 30 + 20 = 90k
```

---

## 📊 VÍ DỤ THỰC TẾ

### Kịch Bản 1: Áp Dụng Voucher Thành Công

```javascript
// User có giỏ hàng
cart = {
  items: [
    { name: 'Burger', price: 50, quantity: 2 },  // 100k
    { name: 'Pizza', price: 80, quantity: 1 }    // 80k
  ],
  subtotal: 180k
}

// User nhập mã: FOOD10
voucher = {
  code: 'FOOD10',
  type: 'percent',
  value: 10,
  minOrder: 100,
  maxDiscount: 50,
  usageLimit: 100,
  usedCount: 45,
  isActive: true,
  startDate: '2025-01-01',
  endDate: '2025-12-31'
}

// BƯỚC 1: Validate
validateVoucher('FOOD10', 180)
→ ✓ Mã tồn tại
→ ✓ isActive = true
→ ✓ Chưa hết hạn
→ ✓ usedCount (45) < usageLimit (100)
→ ✓ orderAmount (180) ≥ minOrder (100)
→ Result: VALID

// BƯỚC 2: Tính giảm giá
discount = 180 * 10 / 100 = 18k
18k < 50k (maxDiscount) → discount = 18k

// BƯỚC 3: Tính tổng
subtotal = 180k
discount = 18k
deliveryFee = 20k
total = 180 - 18 + 20 = 182k

// BƯỚC 4: Thanh toán thành công
useVoucher('FOOD10')
→ usedCount: 45 → 46
```

### Kịch Bản 2: Voucher Không Đủ Điều Kiện

```javascript
// User có giỏ hàng
cart = {
  subtotal: 80k
}

// User nhập mã: SALE50
voucher = {
  code: 'SALE50',
  type: 'fixed',
  value: 50,
  minOrder: 100,  // Yêu cầu tối thiểu 100k
  usageLimit: 50,
  usedCount: 30,
  isActive: true
}

// BƯỚC 1: Validate
validateVoucher('SALE50', 80)
→ ✓ Mã tồn tại
→ ✓ isActive = true
→ ✓ Chưa hết hạn
→ ✓ usedCount (30) < usageLimit (50)
→ ✗ orderAmount (80) < minOrder (100)
→ Result: INVALID
→ Message: "Đơn hàng tối thiểu 100k để sử dụng mã này"

// User không thể áp dụng voucher
```

### Kịch Bản 3: Voucher Hết Lượt

```javascript
// User nhập mã: FREESHIP
voucher = {
  code: 'FREESHIP',
  type: 'freeship',
  usageLimit: 100,
  usedCount: 100,  // Đã hết lượt
  isActive: true
}

// BƯỚC 1: Validate
validateVoucher('FREESHIP', 200)
→ ✓ Mã tồn tại
→ ✓ isActive = true
→ ✗ usedCount (100) ≥ usageLimit (100)
→ Result: INVALID
→ Message: "Mã voucher đã hết lượt sử dụng"
```

---

## 🎯 TỐI ƯU HÓA

### 1. Caching Voucher
```javascript
// Cache voucher thường dùng trong Redis
const cachedVoucher = await redis.get(`voucher:${code}`);
if (cachedVoucher) {
  return JSON.parse(cachedVoucher);
}

const voucher = await voucherModel.findOne({ code });
await redis.set(`voucher:${code}`, JSON.stringify(voucher), 'EX', 3600);
```

### 2. Index Database
```javascript
// Tạo index cho trường code
voucherSchema.index({ code: 1 });
voucherSchema.index({ isActive: 1, endDate: 1 });
```

### 3. Batch Validation
```javascript
// Validate nhiều voucher cùng lúc
async function validateMultipleVouchers(codes, orderAmount) {
  const vouchers = await voucherModel.find({ 
    code: { $in: codes },
    isActive: true 
  });
  
  return vouchers.map(v => ({
    code: v.code,
    valid: checkVoucherConditions(v, orderAmount).valid
  }));
}
```

---

## 📈 ĐỘ PHỨC TẠP TỔNG THỂ

| Thuật Toán | Time | Space |
|------------|------|-------|
| Validate Voucher | O(1) | O(1) |
| Tính Giảm Giá | O(1) | O(1) |
| Tạo Mã Unique | O(n) | O(1) |
| Kiểm Tra Điều Kiện | O(1) | O(1) |
| Sử Dụng Voucher | O(1) | O(1) |
| Tính Tổng Đơn | O(1) | O(1) |

**Kết luận**: Hệ thống voucher có độ phức tạp rất tốt, hầu hết operations đều O(1).

---

## 🔒 BẢO MẬT

### 1. Prevent Brute Force
```javascript
// Rate limiting: Chỉ cho thử 5 mã/phút
const attempts = await redis.incr(`voucher_attempts:${userId}`);
if (attempts > 5) {
  return { error: "Quá nhiều lần thử, vui lòng đợi" };
}
await redis.expire(`voucher_attempts:${userId}`, 60);
```

### 2. Prevent Race Condition
- Sử dụng atomic operations ($inc)
- Transaction khi cần thiết

### 3. Validate Input
```javascript
// Sanitize input
const code = input.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
if (code.length > 20) {
  return { error: "Mã không hợp lệ" };
}
```

---

## 🎉 KẾT LUẬN

Hệ thống voucher sử dụng các thuật toán:
1. **Validation Algorithm** - Kiểm tra điều kiện
2. **Discount Calculation** - Tính giảm giá
3. **Code Generation** - Tạo mã unique
4. **Atomic Update** - Cập nhật thread-safe
5. **Decision Tree** - Kiểm tra điều kiện phức tạp

Tất cả đều được tối ưu với độ phức tạp O(1), đảm bảo hiệu suất cao!
