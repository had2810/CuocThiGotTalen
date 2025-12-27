import type { TimeSlot } from '@/types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const getAuthHeaders = () => {
  const token = localStorage.getItem('authToken');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

export const timeSlotService = {
  /**
   * Get all time slots (Admin only)
   */
  async getAll(): Promise<TimeSlot[]> {
    const response = await fetch(`${API_URL}/time-slots`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch time slots');
    }
    
    const data = await response.json();
    return data.data || data;
  },

  /**
   * Get active time slots (Public)
   */
  async getActive(): Promise<TimeSlot[]> {
    const response = await fetch(`${API_URL}/time-slots/active`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch active time slots');
    }
    
    const data = await response.json();
    return data.data || data;
  },

  /**
   * Get available time slots for a specific date (Public)
   */
  async getAvailableForDate(date: string): Promise<TimeSlot[]> {
    const response = await fetch(`${API_URL}/time-slots/available/${date}`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch available time slots');
    }
    
    const data = await response.json();
    return data.data || data;
  },

  /**
   * Get time slot by ID (Admin only)
   */
  async getById(id: string): Promise<TimeSlot> {
    const response = await fetch(`${API_URL}/time-slots/${id}`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch time slot');
    }
    
    const data = await response.json();
    return data.data || data;
  },

  /**
   * Create new time slot (Admin only)
   */
  async create(timeSlot: Partial<TimeSlot>): Promise<TimeSlot> {
    const response = await fetch(`${API_URL}/time-slots`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(timeSlot),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create time slot');
    }
    
    const data = await response.json();
    return data.data || data;
  },

  /**
   * Update time slot (Admin only)
   */
  async update(id: string, timeSlot: Partial<TimeSlot>): Promise<TimeSlot> {
    const response = await fetch(`${API_URL}/time-slots/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(timeSlot),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update time slot');
    }
    
    const data = await response.json();
    return data.data || data;
  },

  /**
   * Delete time slot (Admin only)
   */
  async delete(id: string): Promise<void> {
    const response = await fetch(`${API_URL}/time-slots/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to delete time slot');
    }
  },

  /**
   * Validate time slot booking (Public)
   */
  async validateBooking(slotId: string, pickupDate: string): Promise<{
    valid: boolean;
    slot: TimeSlot;
    pickupDateTime: string;
    bookedCount: number;
    remainingCapacity: number;
  }> {
    const response = await fetch(`${API_URL}/time-slots/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slotId, pickupDate }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Validation failed');
    }
    
    const data = await response.json();
    return data.data || data;
  },

  /**
   * Get statistics (Admin only)
   */
  async getStats(startDate: string, endDate: string): Promise<any[]> {
    const response = await fetch(
      `${API_URL}/time-slots/stats?startDate=${startDate}&endDate=${endDate}`,
      { headers: getAuthHeaders() }
    );
    
    if (!response.ok) {
      throw new Error('Failed to fetch statistics');
    }
    
    const data = await response.json();
    return data.data || data;
  },
};
