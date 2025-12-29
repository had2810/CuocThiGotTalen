// API Response
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// Pagination
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
}

// Category
export interface Category {
  id?: string;
  _id?: string;
  name: string;
  slug?: string;
  image_url?: string | null;
  description?: string;
  parent?: string | Category;
  isActive?: boolean;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Product
export interface Product {
  _id?: string;
  id?: string;
  name: string;
  slug?: string;
  description?: string;
  category?: string | Category;
  price: number;
  originalPrice?: number;
  discount?: number;
  images?: string[];
  status?: 'active' | 'inactive';
  isActive?: boolean;
  
  isDeleted?: boolean;
  soldCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

// Order
export interface Order {
  _id?: string;
  id?: string;
  orderCode: string;
  userId: {
    _id: string;
    fullName: string;
    email: string;
    phone?: string;
    avatar_url?: string;
  };
  items: OrderItem[];
  subtotal?: number;
  couponCode?: string;
  couponDiscount?: number;
  pointsUsed?: number;
  pointsDiscount?: number;
  totalAmount: number;
  qrCodeUrl?: string; // Cloudinary URL for pickup QR code
  paymentMethod: 'COD' | 'MoMo' | 'Banking';
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  paidAt?: string;
  orderStatus: 'Pending' | 'Confirmed' | 'Preparing' | 'Ready' | 'Delivered' | 'Cancelled';
  
  // ⭐ Pre-order Scheduling Fields (Phase 2)
  pickupDate?: string;           // Ngày nhận hàng (YYYY-MM-DD)
  pickupSlot?: TimeSlot | string; // Ca nhận hàng (populated hoặc ID)
  mealType?: 'breakfast' | 'lunch'; // Loại bữa ăn
  
  // Pickup/Table fields (Phase 1)
  pickupMethod?: 'delivery' | 'pickup' | 'dine-in';
  tableNumber?: string;
  pickupTime?: string;
  readyAt?: string;
  
  deliveredAt?: string;
  note?: string;
  statusLog?: {
    status: string;
    time: string;
    note?: string;
  }[];
  deliveryInfo?: {
    phone: string;
    address: string;
    note?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

// Time Slot (Phase 2 - Pre-order Scheduling)
export interface TimeSlot {
  _id?: string;
  id?: string;
  name: string;
  mealType: 'breakfast' | 'lunch'; // NEW: Loại bữa ăn (đồng bộ với DailyMenu)
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  orderWindowStart?: string; // "HH:mm" - Giờ bắt đầu cho phép đặt
  orderWindowEnd?: string;   // "HH:mm" - Giờ kết thúc cho phép đặt
  capacity?: number; // Giới hạn số đơn (0 = không giới hạn)
  isActive: boolean;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  
  // Virtual/Runtime fields
  label?: string; // "name (startTime - endTime)"
}

export interface OrderItem {
  productId: string | Product;
  productName: string;
  quantity: number;
  price: number;
  subtotal: number;
}

// Auth
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    avatar_url?: string;
    role: {
      role: string;
    };
    status: string;
  };
  token: string;
}
