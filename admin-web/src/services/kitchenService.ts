import axios from 'axios';
import type { Order } from '../types';
import { authService } from './authService';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const getAuthHeaders = () => ({
  Authorization: `Bearer ${authService.getToken()}`,
});

export interface KitchenStats {
  confirmed: number;
  preparing: number;
  ready: number;
  completedToday: number;
  totalActive: number;
}

export interface WaitTime {
  activeOrders: number;
  estimatedMinutes: number;
  estimatedTime: string;
}

export const kitchenService = {
  // Get all active kitchen orders
  getActiveOrders: async (): Promise<Order[]> => {
    const response = await axios.get(`${API_URL}/kitchen/orders`, {
      headers: getAuthHeaders(),
    });
    return response.data.data;
  },

  // Get orders by status
  getOrdersByStatus: async (status: 'Confirmed' | 'Preparing' | 'Ready'): Promise<Order[]> => {
    const response = await axios.get(`${API_URL}/kitchen/orders/${status}`, {
      headers: getAuthHeaders(),
    });
    return response.data.data;
  },

  // Update order status
  updateStatus: async (orderId: string, status: string, note?: string): Promise<Order> => {
    const response = await axios.put(
      `${API_URL}/kitchen/orders/${orderId}/status`,
      { status, note },
      { headers: getAuthHeaders() }
    );
    return response.data.data.order;
  },

  // Get kitchen statistics
  getStats: async (): Promise<KitchenStats> => {
    const response = await axios.get(`${API_URL}/kitchen/stats`, {
      headers: getAuthHeaders(),
    });
    return response.data.data;
  },

  // Get estimated wait time
  getWaitTime: async (): Promise<WaitTime> => {
    const response = await axios.get(`${API_URL}/kitchen/wait-time`, {
      headers: getAuthHeaders(),
    });
    return response.data.data;
  },

  // Bulk update order statuses
  bulkUpdateStatus: async (orderIds: string[], status: string, note?: string): Promise<any> => {
    const response = await axios.put(
      `${API_URL}/kitchen/orders/bulk/status`,
      { orderIds, status, note },
      { headers: getAuthHeaders() }
    );
    return response.data.data;
  },
};
