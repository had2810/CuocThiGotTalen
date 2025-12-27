import api from '@/lib/api';
import type { ApiResponse, Order, PaginatedResponse } from '@/types';

export const orderService = {
  // Get all orders
  async getAll(params?: {
    userId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<Order[] | PaginatedResponse<Order>> {
    const { data } = await api.get<ApiResponse<Order[] | PaginatedResponse<Order>>>('/orders', { params });
    return data.data;
  },

  // Get order by ID
  async getById(id: string): Promise<Order> {
    const { data} = await api.get<ApiResponse<Order>>(`/orders/${id}`);
    return data.data;
  },

  // Update order status
  async updateStatus(id: string, status: string, note?: string): Promise<Order> {
    const { data } = await api.put<ApiResponse<{ message: string; order: Order }>>(`/orders/${id}/status`, {
      status,
      note,
    });
    return data.data.order;
  },

  // Update payment status
  async updatePaymentStatus(id: string, paymentStatus: string, paidAt?: string): Promise<Order> {
    const { data } = await api.put<ApiResponse<{ message: string; order: Order }>>(`/orders/${id}/payment`, {
      paymentStatus,
      paidAt,
    });
    return data.data.order;
  },

  // Delete order
  async delete(id: string): Promise<void> {
    await api.delete(`/orders/${id}`);
  },

  // Get QR Code URL
  async getQRCode(id: string): Promise<{ qrCodeUrl: string; orderCode: string }> {
    const { data } = await api.get<ApiResponse<{ qrCodeUrl: string; orderCode: string; orderStatus: string; paymentStatus: string }>>(`/orders/${id}/qr-code`);
    return data.data;
  },
};
