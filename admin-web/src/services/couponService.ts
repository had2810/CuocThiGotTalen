import api from '@/lib/api';
import type { ApiResponse } from '@/types';
import type { Coupon, CouponListResponse, CouponValidation, CouponStats } from '@/types/coupon';

export const couponService = {
  // Get all coupons with pagination
  async getCoupons(page: number = 1, limit: number = 20, filters?: {
    isActive?: boolean;
    search?: string;
  }): Promise<CouponListResponse> {
    try {
      const params: any = { page, limit };
      if (filters?.isActive !== undefined) params.isActive = filters.isActive;
      if (filters?.search) params.search = filters.search;
      
      const { data } = await api.get<ApiResponse<CouponListResponse>>('/coupons', { params });
      return data.data;
    } catch (error) {
      console.error('Error in getCoupons:', error);
      return { items: [], total: 0, page: 1, limit: 20 };
    }
  },

  // Get coupon by ID
  async getCouponById(couponId: string): Promise<Coupon | null> {
    try {
      const { data } = await api.get<ApiResponse<Coupon>>(`/coupons/${couponId}`);
      return data.data;
    } catch (error) {
      console.error('Error in getCouponById:', error);
      return null;
    }
  },

  // Create coupon
  async createCoupon(couponData: Partial<Coupon>): Promise<Coupon | null> {
    try {
      const { data } = await api.post<ApiResponse<{ coupon: Coupon }>>('/coupons', couponData);
      return data.data.coupon;
    } catch (error) {
      console.error('Error in createCoupon:', error);
      throw error;
    }
  },

  // Update coupon
  async updateCoupon(couponId: string, couponData: Partial<Coupon>): Promise<Coupon | null> {
    try {
      const { data } = await api.put<ApiResponse<{ coupon: Coupon }>>(`/coupons/${couponId}`, couponData);
      return data.data.coupon;
    } catch (error) {
      console.error('Error in updateCoupon:', error);
      throw error;
    }
  },

  // Delete coupon
  async deleteCoupon(couponId: string): Promise<void> {
    try {
      await api.delete(`/coupons/${couponId}`);
    } catch (error) {
      console.error('Error in deleteCoupon:', error);
      throw error;
    }
  },

  // Toggle coupon status
  async toggleCouponStatus(couponId: string): Promise<Coupon | null> {
    try {
      const { data } = await api.patch<ApiResponse<{ coupon: Coupon }>>(`/coupons/${couponId}/toggle-status`);
      return data.data.coupon;
    } catch (error) {
      console.error('Error in toggleCouponStatus:', error);
      throw error;
    }
  },

  // Validate coupon (for preview)
  async validateCoupon(code: string, userId: string, cartTotal: number): Promise<CouponValidation> {
    try {
      const { data } = await api.post<ApiResponse<CouponValidation>>('/coupons/validate', {
        code,
        userId,
        cartTotal,
      });
      return data.data;
    } catch (error: any) {
      console.error('Error in validateCoupon:', error);
      return {
        valid: false,
        message: error.response?.data?.message || 'Lỗi khi validate coupon',
      };
    }
  },

  // Get coupon statistics
  async getCouponStats(couponId: string): Promise<CouponStats | null> {
    try {
      const { data } = await api.get<ApiResponse<CouponStats>>(`/coupons/${couponId}/stats`);
      return data.data;
    } catch (error) {
      console.error('Error in getCouponStats:', error);
      return null;
    }
  },
};
