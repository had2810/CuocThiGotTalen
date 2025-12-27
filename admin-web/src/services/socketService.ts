import { io, Socket } from 'socket.io-client';
import { authService } from './authService';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect() {
    if (this.socket?.connected) {
      console.log('🔌 Socket already connected');
      return this.socket;
    }

    const token = authService.getToken();
    if (!token) {
      console.warn('⚠️ No token available for socket connection');
      return null;
    }

    console.log('🔌 Connecting to Socket.io...');
    
    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: this.maxReconnectAttempts,
    });

    this.setupEventListeners();
    
    // Auto join admin room if user is admin/staff
    const userId = localStorage.getItem('userId');
    const role = localStorage.getItem('userRole');
    
    if (userId && (role === 'Admin' || role === 'Staff')) {
      this.socket.on('connect', () => {
        console.log('✅ Socket connected, joining admin room...');
        this.socket?.emit('join_admin_room', { userId, role: role.toLowerCase() });
      });
    }

    return this.socket;
  }

  private setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ Socket connected:', this.socket?.id);
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason);
      if (reason === 'io server disconnect') {
        // Server disconnected, try to reconnect
        this.socket?.connect();
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error.message);
      this.reconnectAttempts++;
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('❌ Max reconnection attempts reached');
        this.disconnect();
      }
    });

    this.socket.on('admin_room_joined', (data) => {
      console.log('✅ Joined admin room:', data);
    });

    this.socket.on('error', (error) => {
      console.error('❌ Socket error:', error);
    });
  }

  disconnect() {
    if (this.socket) {
      console.log('🔌 Disconnecting socket...');
      this.socket.disconnect();
      this.socket = null;
    }
  }

  onNewOrder(callback: (data: any) => void) {
    if (!this.socket) {
      console.warn('⚠️ Socket not connected, cannot listen to new_order');
      return;
    }
    
    this.socket.on('new_order', (data) => {
      console.log('📦 New order received:', data);
      callback(data);
    });
  }

  offNewOrder() {
    if (this.socket) {
      this.socket.off('new_order');
    }
  }

  getSocket() {
    return this.socket;
  }

  isConnected() {
    return this.socket?.connected || false;
  }
}

// Export singleton instance
export const socketService = new SocketService();
