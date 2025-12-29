import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Eye, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { orderService } from '@/services/orderService';
import { socketService } from '@/services/socketService';
import type { Order } from '@/types';
import OrderDetailDialog from '@/components/orders/OrderDetailDialog';
import { formatCurrency, formatDate } from '@/lib/utils';

type OrderStatus = 'Pending' | 'Confirmed' | 'Delivered' | 'Cancelled';
type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

const ORDER_STATUS_MAP: Record<OrderStatus, { label: string; color: string }> = {
  Pending: { label: 'Chờ xác nhận', color: 'bg-yellow-100 text-yellow-800' },
  Confirmed: { label: 'Đã xác nhận', color: 'bg-blue-100 text-blue-800' },
  Delivered: { label: 'Đã giao', color: 'bg-green-100 text-green-800' },
  Cancelled: { label: 'Đã hủy', color: 'bg-red-100 text-red-800' },
};

const PAYMENT_STATUS_MAP: Record<PaymentStatus, { label: string; color: string }> = {
  Pending: { label: 'Chờ thanh toán', color: 'bg-yellow-100 text-yellow-800' },
  Paid: { label: 'Đã thanh toán', color: 'bg-green-100 text-green-800' },
  Failed: { label: 'Thất bại', color: 'bg-red-100 text-red-800' },
  Refunded: { label: 'Hoàn tiền', color: 'bg-purple-100 text-purple-800' },
};

export default function OrdersPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  // Setup Socket.io for real-time notifications
  useEffect(() => {
    console.log('📡 Setting up Socket.io for OrdersPage...');
    socketService.connect();

    socketService.onNewOrder((data) => {
      console.log('🔔 New order notification received:', data);
      
      // Show toast notification with sound
      toast.success(data.message || 'Đơn hàng mới!', {
        description: `Mã đơn: ${data.order.orderCode}`,
        duration: 5000,
        action: {
          label: 'Xem',
          onClick: () => {
            setSelectedOrder(data.order);
            setDetailDialogOpen(true);
          },
        },
      });

      // Play notification sound
      const audio = new Audio('/notification.mp3');
      audio.play().catch(() => console.log('Could not play notification sound'));

      // Refresh orders list
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    });

    return () => {
      console.log('📡 Cleaning up Socket.io listeners...');
      socketService.offNewOrder();
    };
  }, [queryClient]);

  // Fetch orders
  const { data: ordersData, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => orderService.getAll(),
  });

  const orders = Array.isArray(ordersData) ? ordersData : ordersData?.items || [];

  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      orderService.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Cập nhật trạng thái thành công');
    },
    onError: () => {
      toast.error('Cập nhật trạng thái thất bại');
    },
  });

  const handleViewDetail = (order: Order) => {
    setSelectedOrder(order);
    setDetailDialogOpen(true);
  };

  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    if (confirm(`Bạn có chắc muốn chuyển trạng thái đơn hàng sang "${ORDER_STATUS_MAP[newStatus].label}"?`)) {
      updateStatusMutation.mutate({ id: orderId, status: newStatus });
    }
  };

  const filteredOrders = statusFilter
    ? orders.filter((order: Order) => order.orderStatus === statusFilter)
    : orders;

  // Filter by date
  const dateFilteredOrders = filteredOrders.filter((order: Order) => {
    if (dateFilter === 'all') return true;
    
    const orderDate = new Date(order.createdAt || '');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (dateFilter === 'today') {
      const orderDay = new Date(orderDate);
      orderDay.setHours(0, 0, 0, 0);
      return orderDay.getTime() === today.getTime();
    }
    
    if (dateFilter === 'week') {
      const weekAgo = new Date(today);
      weekAgo.setDate(today.getDate() - 7);
      return orderDate >= weekAgo;
    }
    
    if (dateFilter === 'month') {
      const monthAgo = new Date(today);
      monthAgo.setMonth(today.getMonth() - 1);
      return orderDate >= monthAgo;
    }
    
    return true;
  });

  // Calculate statistics
  const stats = {
    total: dateFilteredOrders.length,
    totalAmount: dateFilteredOrders
      .filter(order => order.paymentStatus === 'Paid')
      .reduce((sum, order) => sum + (order.totalAmount || 0), 0),
    paid: dateFilteredOrders.filter(o => o.paymentStatus === 'Paid').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Đơn hàng</h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span>Tổng: {stats.total} đơn</span>
            <span className="text-gray-400">•</span>
            <span className="text-green-600 font-medium">{formatCurrency(stats.totalAmount)}</span>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-sm text-gray-600">Tổng đơn hàng</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-sm text-gray-600">Đã thanh toán</div>
          <div className="text-2xl font-bold text-green-600 mt-1">{stats.paid}</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-sm text-gray-600">Tổng doanh thu</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{formatCurrency(stats.totalAmount)}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        {/* Date Filter Buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => setDateFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              dateFilter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Tất cả
          </button>
          <button
            onClick={() => setDateFilter('today')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              dateFilter === 'today'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Hôm nay
          </button>
          <button
            onClick={() => setDateFilter('week')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              dateFilter === 'week'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            7 ngày qua
          </button>
          <button
            onClick={() => setDateFilter('month')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              dateFilter === 'month'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            30 ngày qua
          </button>
        </div>

        {/* Status Filter */}
        <div className="relative min-w-[250px]">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none appearance-none bg-white"
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(ORDER_STATUS_MAP).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Orders Table */}
      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Đang tải...</div>
      ) : dateFilteredOrders.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          Không có đơn hàng nào
        </div>
      ) : (
        // All orders view
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mã đơn
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Khách hàng
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ca nhận / Ngày nhận
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tổng tiền
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thanh toán
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ngày đặt
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {dateFilteredOrders.map((order: Order) => {
                  const user = typeof order.userId === 'object' ? order.userId : null;
                  return (
                    <tr key={order._id || order.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{order.orderCode}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">
                            {user?.fullName || 'N/A'}
                          </div>
                          <div className="text-gray-500">{user?.email || ''}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          {order.pickupSlot && typeof order.pickupSlot === 'object' && (
                            <div className="flex items-center gap-1">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                order.mealType === 'breakfast' 
                                  ? 'bg-orange-100 text-orange-800' 
                                  : 'bg-green-100 text-green-800'
                              }`}>
                                {order.mealType === 'breakfast' ? '🌅 Sáng' : '🍱 Trưa'}
                              </span>
                              <span className="text-sm font-medium text-gray-900">
                                {order.pickupSlot.startTime} - {order.pickupSlot.endTime}
                              </span>
                            </div>
                          )}
                          {order.pickupDate && (
                            <div className="text-xs text-gray-500">
                              📅 {new Date(order.pickupDate).toLocaleDateString('vi-VN')}
                            </div>
                          )}
                          {order.tableNumber && (
                            <div className="text-xs font-medium text-purple-600">
                              🪑 Bàn {order.tableNumber}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">
                          {formatCurrency(order.totalAmount)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="text-sm text-gray-900">
                            {order.paymentMethod === 'MoMo' ? 'MoMo' : 'COD'}
                          </div>
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              PAYMENT_STATUS_MAP[order.paymentStatus as PaymentStatus]?.color ||
                              'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {PAYMENT_STATUS_MAP[order.paymentStatus as PaymentStatus]?.label ||
                              order.paymentStatus}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={order.orderStatus}
                          onChange={(e) =>
                            handleStatusChange(
                              order._id || order.id!,
                              e.target.value as OrderStatus
                            )
                          }
                          className={`text-xs font-medium px-2 py-1 rounded-full outline-none border-0 ${
                            ORDER_STATUS_MAP[order.orderStatus as OrderStatus]?.color ||
                            'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {Object.entries(ORDER_STATUS_MAP).map(([value, { label }]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-500">
                          {order.createdAt ? formatDate(order.createdAt) : 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleViewDetail(order)}
                          className="text-blue-600 hover:text-blue-800 transition inline-flex items-center gap-1 text-sm"
                        >
                          <Eye className="w-4 h-4" />
                          Xem
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Detail Dialog */}
      <OrderDetailDialog
        open={detailDialogOpen}
        onClose={() => setDetailDialogOpen(false)}
        order={selectedOrder}
      />
    </div>
  );
}
