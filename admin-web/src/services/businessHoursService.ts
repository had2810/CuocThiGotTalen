import axios from 'axios';
import type { BusinessHours } from '../types/businessHours';
import { authService } from './authService';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const getAuthHeaders = () => ({
  Authorization: `Bearer ${authService.getToken()}`,
});

export const businessHoursService = {
  // Lấy tất cả lịch tuần
  getAll: async (): Promise<BusinessHours[]> => {
    const response = await axios.get(`${API_URL}/business-hours`, {
      headers: getAuthHeaders(),
    });
    return response.data.data;
  },

  // Lấy lịch tuần hiện tại
  getCurrentWeek: async (): Promise<BusinessHours> => {
    const response = await axios.get(`${API_URL}/business-hours/current-week`, {
      headers: getAuthHeaders(),
    });
    return response.data.data;
  },

  // Tạo lịch làm việc cho cả tuần
  createWeekSchedule: async (data: {
    weekStartDate: string;
    weekEndDate: string;
    activeDays: number[];
    note?: string;
  }): Promise<BusinessHours> => {
    const response = await axios.post(`${API_URL}/business-hours`, data, {
      headers: getAuthHeaders(),
    });
    return response.data.data.schedule;
  },

  // Cập nhật lịch tuần
  update: async (id: string, data: Partial<BusinessHours>): Promise<BusinessHours> => {
    const response = await axios.put(`${API_URL}/business-hours/${id}`, data, {
      headers: getAuthHeaders(),
    });
    return response.data.data.schedule;
  },

  // Xóa lịch tuần
  delete: async (id: string): Promise<void> => {
    await axios.delete(`${API_URL}/business-hours/${id}`, {
      headers: getAuthHeaders(),
    });
  },

  // Đặt làm lịch hiện tại
  setCurrentWeek: async (id: string): Promise<BusinessHours> => {
    const response = await axios.put(`${API_URL}/business-hours/${id}/set-current`, {}, {
      headers: getAuthHeaders(),
    });
    return response.data.data.schedule;
  },

  // Kiểm tra ngày có làm việc không
  checkWorkingDay: async (date?: string): Promise<{ date: string; isWorkingDay: boolean }> => {
    const response = await axios.get(`${API_URL}/business-hours/check-working-day`, {
      params: { date },
      headers: getAuthHeaders(),
    });
    return response.data.data;
  },
};
