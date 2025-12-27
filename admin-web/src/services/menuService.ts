import api from '@/lib/api';
import type { ApiResponse } from '@/types';

export interface DailyMenuItem {
  productId: string | {
    _id: string;
    name: string;
    images: string[];
    price: number;
    category?: string;
  };
  specialPrice: number | null;
  isAvailable: boolean;
}

export interface DailyMenu {
  _id: string;
  date: string;
  mealType: 'breakfast' | 'lunch';
  items: DailyMenuItem[];
  status: 'draft' | 'published' | 'archived';
  note: string;
  createdBy?: {
    _id: string;
    fullName: string;
    email: string;
  };
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMenuData {
  date: string;
  mealType: 'breakfast' | 'lunch';
  items: {
    productId: string;
    specialPrice?: number | null;
    isAvailable?: boolean;
  }[];
  note?: string;
}

export interface UpdateMenuData {
  items?: {
    productId: string;
    specialPrice?: number | null;
    isAvailable?: boolean;
  }[];
  note?: string;
  status?: 'draft' | 'published' | 'archived';
}

export const menuService = {
  // Tạo menu mới
  async create(data: CreateMenuData): Promise<DailyMenu> {
    const { data: response } = await api.post<ApiResponse<DailyMenu>>('/menus', data);
    return response.data;
  },

  // Lấy menu theo ngày và bữa
  async getByDateAndMeal(date: string, mealType: 'breakfast' | 'lunch'): Promise<DailyMenu | null> {
    try {
      const { data: response } = await api.get<ApiResponse<DailyMenu>>('/menus/by-date', {
        params: { date, mealType },
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  // Lấy menu theo khoảng ngày (cho calendar view)
  async getByDateRange(
    startDate: string,
    endDate: string,
    mealType?: 'breakfast' | 'lunch'
  ): Promise<DailyMenu[]> {
    const { data: response } = await api.get<ApiResponse<DailyMenu[]>>('/menus/range', {
      params: { startDate, endDate, mealType },
    });
    return response.data;
  },

  // Lấy menu theo ID
  async getById(id: string): Promise<DailyMenu> {
    const { data: response } = await api.get<ApiResponse<DailyMenu>>(`/menus/${id}`);
    return response.data;
  },

  // Cập nhật menu
  async update(id: string, data: UpdateMenuData): Promise<DailyMenu> {
    const { data: response } = await api.put<ApiResponse<DailyMenu>>(`/menus/${id}`, data);
    return response.data;
  },

  // Publish menu
  async publish(id: string): Promise<DailyMenu> {
    const { data: response } = await api.post<ApiResponse<{ message: string; menu: DailyMenu }>>(
      `/menus/${id}/publish`
    );
    return response.data.menu;
  },

  // Archive menu
  async archive(id: string): Promise<DailyMenu> {
    const { data: response } = await api.post<ApiResponse<{ message: string; menu: DailyMenu }>>(
      `/menus/${id}/archive`
    );
    return response.data.menu;
  },

  // Xóa menu
  async delete(id: string): Promise<void> {
    await api.delete(`/menus/${id}`);
  },

  // Copy menu từ ngày khác
  async copyFrom(
    sourceDate: string,
    sourceMealType: 'breakfast' | 'lunch',
    targetDate: string,
    targetMealType: 'breakfast' | 'lunch'
  ): Promise<DailyMenu> {
    const { data: response } = await api.post<ApiResponse<{ message: string; menu: DailyMenu }>>(
      '/menus/copy',
      {
        sourceDate,
        sourceMealType,
        targetDate,
        targetMealType,
      }
    );
    return response.data.menu;
  },

  // API public cho khách hàng
  async getAvailableMenu(date: string, mealType: 'breakfast' | 'lunch'): Promise<DailyMenu | null> {
    try {
      const { data: response } = await api.get<ApiResponse<DailyMenu>>('/menus/public/available', {
        params: { date, mealType },
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },
};
