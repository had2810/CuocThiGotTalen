import api from '@/lib/api';
import type { ApiResponse } from '@/types';
import type { User, UserListResponse, LoyaltyHistoryItem, OrderItem } from '@/types/user';

export const userService = {
  // Get all users with pagination
  async getUsers(page: number = 1, limit: number = 20, filters?: {
    status?: string;
    role?: string;
  }): Promise<UserListResponse> {
    try {
      const params: any = { page, limit };
      if (filters?.status) params.status = filters.status;
      if (filters?.role) params.role = filters.role;
      
      const { data } = await api.get<ApiResponse<UserListResponse>>('/users', { params });
      return data.data;
    } catch (error) {
      console.error('Error in getUsers:', error);
      return { items: [], total: 0, page: 1, limit: 20 };
    }
  },

  // Get user by ID
  async getUserById(userId: string): Promise<User | null> {
    try {
      const { data } = await api.get<ApiResponse<User>>(`/users/${userId}`);
      return data.data;
    } catch (error) {
      console.error('Error in getUserById:', error);
      return null;
    }
  },

  // Update user
  async updateUser(userId: string, userData: Partial<User>): Promise<User | null> {
    try {
      const { data } = await api.put<ApiResponse<User>>(`/users/${userId}`, userData);
      return data.data;
    } catch (error) {
      console.error('Error in updateUser:', error);
      throw error;
    }
  },

  // Change user status
  async changeUserStatus(userId: string, status: 'active' | 'inactive'): Promise<User | null> {
    try {
      const { data } = await api.patch<ApiResponse<User>>(`/users/${userId}/status`, { status });
      return data.data;
    } catch (error) {
      console.error('Error in changeUserStatus:', error);
      throw error;
    }
  },

  // Get user's loyalty history (from notifications)
  async getLoyaltyHistory(userId: string, page: number = 1, limit: number = 50): Promise<{
    notifications: LoyaltyHistoryItem[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const { data } = await api.get<ApiResponse<any>>(`/notifications/${userId}`, {
        params: { page, limit }
      });
      
      // Filter only loyalty-related notifications
      const loyaltyNotifications = data.data.notifications.filter(
        (n: LoyaltyHistoryItem) => n.type === 'loyalty' || n.type === 'order'
      );
      
      return {
        notifications: loyaltyNotifications,
        total: data.data.total,
        page: data.data.page,
        totalPages: data.data.totalPages,
      };
    } catch (error) {
      console.error('Error in getLoyaltyHistory:', error);
      return { notifications: [], total: 0, page: 1, totalPages: 0 };
    }
  },

  // Get user's orders
  async getUserOrders(userId: string, page: number = 1, limit: number = 20): Promise<{
    items: OrderItem[];
    total: number;
    page: number;
  }> {
    try {
      const { data } = await api.get<ApiResponse<any>>(`/orders`, {
        params: { userId, page, limit }
      });
      return data.data;
    } catch (error) {
      console.error('Error in getUserOrders:', error);
      return { items: [], total: 0, page: 1 };
    }
  },
};
