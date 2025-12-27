# API Guide - Categories và Products

## Base URL
```
https://lizabeth-unblended-brightly.ngrok-free.dev
```

---

## 📁 CATEGORIES API

### 1. Tạo Category (POST)
**Endpoint:** `POST /categories`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Body (JSON):**
```json
{
  "name": "Đồ ăn nhanh",
  "description": "Các món ăn nhanh, tiện lợi",
  "image_url": "https://example.com/images/fastfood.jpg",
  "parent": null
}
```

**Ví dụ với cURL:**
```bash
curl -X POST https://lizabeth-unblended-brightly.ngrok-free.dev/categories \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Đồ ăn nhanh",
    "description": "Các món ăn nhanh, tiện lợi",
    "image_url": "https://example.com/images/fastfood.jpg"
  }'
```

**Response thành công (201):**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Đồ ăn nhanh",
    "description": "Các món ăn nhanh, tiện lợi",
    "image_url": "https://example.com/images/fastfood.jpg",
    "isActive": true,
    "isDeleted": false,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 2. Lấy danh sách Categories (GET)
**Endpoint:** `GET /categories`

**Ví dụ:**
```bash
curl https://lizabeth-unblended-brightly.ngrok-free.dev/categories
```

### 3. Cập nhật Category (PUT)
**Endpoint:** `PUT /categories/:id`

**Body:**
```json
{
  "name": "Đồ ăn nhanh (Updated)",
  "description": "Mô tả mới",
  "image_url": "https://example.com/images/new-image.jpg"
}
```

### 4. Xóa Category (DELETE)
**Endpoint:** `DELETE /categories/:id`

---

## 🛍️ PRODUCTS API

### 1. Tạo Product (POST)
**Endpoint:** `POST /products`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Body (JSON):**
```json
{
  "name": "Bánh mì thịt nướng",
  "description": "Bánh mì thịt nướng thơm ngon, đầy đủ nhân",
  "price": 35000,
  "category": "507f1f77bcf86cd799439011",
  "images": [
    "https://example.com/images/banh-mi-1.jpg",
    "https://example.com/images/banh-mi-2.jpg"
  ],
  "status": "active"
}
```

**Lưu ý:** 
- `category` phải là ObjectId của category đã tồn tại (hoặc `null`)
- `price` là số (Number), bắt buộc
- `images` là mảng các URL ảnh
- `status` có thể là `"active"` hoặc `"inactive"` (mặc định: `"active"`)

**Ví dụ với cURL:**
```bash
curl -X POST https://lizabeth-unblended-brightly.ngrok-free.dev/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Bánh mì thịt nướng",
    "description": "Bánh mì thịt nướng thơm ngon, đầy đủ nhân",
    "price": 35000,
    "category": "507f1f77bcf86cd799439011",
    "images": [
      "https://example.com/images/banh-mi-1.jpg"
    ]
  }'
```

**Response thành công (201):**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439012",
    "name": "Bánh mì thịt nướng",
    "description": "Bánh mì thịt nướng thơm ngon, đầy đủ nhân",
    "price": 35000,
    "category": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Đồ ăn nhanh"
    },
    "images": [
      "https://example.com/images/banh-mi-1.jpg"
    ],
    "status": "active",
    "isDeleted": false,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 2. Lấy danh sách Products (GET)
**Endpoint:** `GET /products`

**Query Parameters:**
- `page` (optional): Số trang (mặc định: 1)
- `limit` (optional): Số items mỗi trang (mặc định: 20, tối đa: 100)
- `category` (optional): Lọc theo category ID
- `q` (optional): Tìm kiếm theo tên hoặc mô tả

**Ví dụ:**
```bash
# Lấy tất cả products
curl https://lizabeth-unblended-brightly.ngrok-free.dev/products

# Lấy products với pagination
curl "https://lizabeth-unblended-brightly.ngrok-free.dev/products?page=1&limit=10"

# Tìm kiếm products
curl "https://lizabeth-unblended-brightly.ngrok-free.dev/products?q=bánh%20mì"

# Lọc theo category
curl "https://lizabeth-unblended-brightly.ngrok-free.dev/products?category=507f1f77bcf86cd799439011"
```

### 3. Lấy Product theo ID (GET)
**Endpoint:** `GET /products/:id`

### 4. Cập nhật Product (PUT)
**Endpoint:** `PUT /products/:id`

**Body:**
```json
{
  "name": "Bánh mì thịt nướng (Updated)",
  "price": 40000,
  "description": "Mô tả mới"
}
```

### 5. Xóa Product (DELETE)
**Endpoint:** `DELETE /products/:id`

---

## 📝 Dữ liệu mẫu để test

### Categories mẫu:
```json
[
  {
    "name": "Đồ ăn nhanh",
    "description": "Các món ăn nhanh, tiện lợi",
    "image_url": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400"
  },
  {
    "name": "Đồ uống",
    "description": "Các loại đồ uống giải khát",
    "image_url": "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400"
  },
  {
    "name": "Tráng miệng",
    "description": "Các món tráng miệng ngọt ngào",
    "image_url": "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400"
  },
  {
    "name": "Món chính",
    "description": "Các món ăn chính đầy đủ dinh dưỡng",
    "image_url": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400"
  }
]
```

### Products mẫu:
```json
[
  {
    "name": "Bánh mì thịt nướng",
    "description": "Bánh mì giòn tan với thịt nướng thơm lừng, kèm rau sống và sốt đặc biệt",
    "price": 35000,
    "images": [
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800"
    ],
    "status": "active"
  },
  {
    "name": "Phở bò",
    "description": "Phở bò truyền thống với nước dùng đậm đà, thịt bò tái chín",
    "price": 55000,
    "images": [
      "https://images.unsplash.com/photo-1529042410759-befb1204b468?w=800"
    ],
    "status": "active"
  },
  {
    "name": "Cà phê đen",
    "description": "Cà phê đen đậm đà, thơm mùi cà phê rang xay",
    "price": 15000,
    "images": [
      "https://images.unsplash.com/photo-1517487881594-2787fef5ebf7?w=800"
    ],
    "status": "active"
  },
  {
    "name": "Bánh flan",
    "description": "Bánh flan mềm mịn, ngọt ngào với caramel",
    "price": 25000,
    "images": [
      "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=800"
    ],
    "status": "active"
  },
  {
    "name": "Cơm tấm sườn",
    "description": "Cơm tấm với sườn nướng thơm lừng, trứng ốp la và đồ chua",
    "price": 60000,
    "images": [
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800"
    ],
    "status": "active"
  }
]
```

**Lưu ý:** Khi tạo products, bạn cần thay `"category"` bằng ObjectId thực tế của category đã tạo trước đó.

---

## 🔧 Sử dụng với Postman

### Tạo Category:
1. Method: `POST`
2. URL: `https://lizabeth-unblended-brightly.ngrok-free.dev/categories`
3. Headers: `Content-Type: application/json`
4. Body (raw JSON): Dán JSON category mẫu ở trên

### Tạo Product:
1. Method: `POST`
2. URL: `https://lizabeth-unblended-brightly.ngrok-free.dev/products`
3. Headers: `Content-Type: application/json`
4. Body (raw JSON): Dán JSON product mẫu (nhớ thay `category` bằng ID thực tế)

---

## ⚠️ Lưu ý quan trọng

1. **Category ID**: Khi tạo product, `category` phải là ObjectId hợp lệ của category đã tồn tại
2. **Price**: Phải là số (Number), không phải string
3. **Images**: Phải là mảng các URL hợp lệ
4. **Status**: Chỉ nhận giá trị `"active"` hoặc `"inactive"`

---

## 📌 Workflow đề xuất

1. **Bước 1**: Tạo các categories trước
2. **Bước 2**: Lấy danh sách categories để lấy ObjectId
3. **Bước 3**: Tạo products với category ID đã lấy được

