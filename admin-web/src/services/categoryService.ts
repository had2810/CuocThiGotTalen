import api from '@/lib/api';
import type { ApiResponse, Category, PaginatedResponse } from '@/types';

export const categoryService = {
  // Get all categories
  async getAll(params?: { active?: boolean }): Promise<Category[]> {
    const { data } = await api.get<ApiResponse<Category[]>>('/categories', { params });
    return data.data;
  },

  // Get categories with pagination
  async getPaginated(page: number = 1, limit: number = 20): Promise<PaginatedResponse<Category>> {
    const { data } = await api.get<ApiResponse<PaginatedResponse<Category>>>('/categories', {
      params: { page, limit },
    });
    return data.data;
  },

  // Get category by ID
  async getById(id: string): Promise<Category> {
    const { data } = await api.get<ApiResponse<Category>>(`/categories/${id}`);
    return data.data;
  },

  // Create category
  async create(category: Partial<Category>): Promise<Category> {
    const { data } = await api.post<ApiResponse<Category>>('/categories', category);
    return data.data;
  },

  // Update category
  async update(id: string, category: Partial<Category>): Promise<Category> {
    const { data } = await api.put<ApiResponse<Category>>(`/categories/${id}`, category);
    return data.data;
  },

  // Delete category (soft delete)
  async delete(id: string): Promise<void> {
    await api.delete(`/categories/${id}`);
  },
};
