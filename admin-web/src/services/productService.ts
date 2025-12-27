import api from '@/lib/api';
import type { ApiResponse, Product, PaginatedResponse } from '@/types';

export const productService = {
  // Get all products
  async getAll(params?: {
    search?: string;
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<Product[]> {
    const { data } = await api.get<ApiResponse<{ items: Product[]; total: number }>>('/products', {
      params: {
        q: params?.search,
        category: params?.category,
        page: params?.page,
        limit: params?.limit,
      },
    });
    return data.data?.items || [];
  },

  // Get product by ID
  async getById(id: string): Promise<Product> {
    const { data } = await api.get<ApiResponse<Product>>(`/products/${id}`);
    return data.data;
  },

  // Create product
  async create(product: Partial<Product>): Promise<Product> {
    const { data } = await api.post<ApiResponse<Product>>('/products', product);
    return data.data;
  },

  // Update product
  async update(id: string, product: Partial<Product>): Promise<Product> {
    const { data } = await api.put<ApiResponse<Product>>(`/products/${id}`, product);
    return data.data;
  },

  // Delete product (soft delete)
  async delete(id: string): Promise<void> {
    await api.delete(`/products/${id}`);
  },
};
