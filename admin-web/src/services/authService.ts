import api from '@/lib/api';
import type { ApiResponse, LoginRequest, LoginResponse } from '@/types';

export const authService = {
  // Login
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const { data } = await api.post<ApiResponse<LoginResponse>>('/auth/login', credentials);
    
    if (data.success && data.data) {
      const { token, user } = data.data;
      localStorage.setItem('token', token);
      localStorage.setItem('userId', user.id);
      localStorage.setItem('userRole', user.role.role);
    }
    
    return data.data;
  },

  // Logout
  async logout(): Promise<void> {
    await api.post('/auth/logout');
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('userRole');
  },

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!localStorage.getItem('token');
  },

  // Check if user is admin
  isAdmin(): boolean {
    const role = localStorage.getItem('userRole');
    return role === 'Admin';
  },

  // Get token
  getToken(): string | null {
    return localStorage.getItem('token');
  },
};
