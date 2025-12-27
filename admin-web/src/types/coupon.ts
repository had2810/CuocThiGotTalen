export interface Coupon {
  id?: string;
  _id?: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number;
  startDate: string;
  endDate: string;
  usageLimit?: number | null;
  usageCount: number;
  usagePerUser: number;
  applicableCategories: string[];
  applicableProducts: string[];
  isActive: boolean;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
  
  // Virtuals
  isExpired?: boolean;
  isNotStarted?: boolean;
  isUsageLimitReached?: boolean;
  remainingUsage?: number;
}

export interface CouponListResponse {
  items: Coupon[];
  total: number;
  page: number;
  limit: number;
}

export interface CouponValidation {
  valid: boolean;
  message: string;
  coupon?: Coupon;
  discount?: number;
  finalTotal?: number;
}

export interface CouponStats {
  code: string;
  totalUsage: number;
  usageLimit: number | null;
  remainingUsage: number;
  uniqueUsers: number;
  usageByUser: Array<{
    user: {
      _id: string;
      fullName: string;
      email: string;
    };
    usedCount: number;
    lastUsedAt: string;
  }>;
  isActive: boolean;
  isExpired: boolean;
}
