export interface Role {
  _id: string;
  role: string;
}

export interface User {
  id?: string;
  _id?: string;
  fullName: string;
  email: string;
  avatar_url?: string;
  active: boolean;
  status: 'active' | 'inactive';
  role: Role | string;
  loyaltyPoints: number;
  pointsHistory?: PointsHistory[];
  createdAt: string;
  updatedAt: string;
  isDeleted?: boolean;
}

export interface PointsHistory {
  _id: string;
  type: 'earn' | 'use' | 'admin_add' | 'admin_subtract';
  points: number;
  orderId?: string;
  description: string;
  createdAt: string;
}

export interface UserListResponse {
  items: User[];
  total: number;
  page: number;
  limit: number;
}

export interface LoyaltyHistoryItem {
  _id: string;
  title: string;
  message: string;
  type: 'loyalty' | 'order';
  relatedData?: {
    orderId?: string;
    points?: number;
  };
  createdAt: string;
  isRead: boolean;
}

export interface OrderItem {
  id?: string;
  _id?: string;
  orderCode: string;
  orderStatus: 'Pending' | 'Confirmed' | 'Delivered' | 'Cancelled';
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  totalAmount: number;
  deliveredAt?: string;
  createdAt: string;
  items: Array<{
    productId?: {
      name?: string;
      image?: string;
    };
    productName?: string;
    quantity: number;
    price: number;
  }>;
}
