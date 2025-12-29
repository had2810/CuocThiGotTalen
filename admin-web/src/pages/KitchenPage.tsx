import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, ChefHat, CheckCircle, Play, AlertCircle, Users, Maximize2, Minimize2 } from 'lucide-react';
import { toast } from 'sonner';
import { kitchenService } from '@/services/kitchenService';
import { socketService } from '@/services/socketService';
import type { Order } from '@/types';
import { formatCurrency } from '@/lib/utils';

interface GroupedOrders {
  slotId: string;
  slotName: string;
  startTime: string;
  endTime: string;
  mealType: string;
  orders: Order[];
}

const KitchenPage = () => {
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'Confirmed' | 'Preparing' | 'Ready'>('all');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set());

  // Setup Socket.io for real-time kitchen updates
  useEffect(() => {
    console.log('📡 Setting up Socket.io for KitchenPage...');
    const socket = socketService.connect();
    
    if (socket) {
      const userId = localStorage.getItem('userId');
      const role = localStorage.getItem('userRole');
      
      // Join kitchen room
      socket.emit('join_kitchen_room', { userId, role: role?.toLowerCase() });
      
      // Listen for order status updates
      socket.on('order_status_updated', (data) => {
        console.log('🔔 Kitchen order status updated:', data);
        toast.info(`Order ${data.orderCode} updated to ${data.newStatus}`);
        queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] });
        queryClient.invalidateQueries({ queryKey: ['kitchen-stats'] });
      });
      
      // Listen for new orders
      socket.on('new_order', (data) => {
        console.log('🔔 New order for kitchen:', data);
        
        // Play notification sound
        const audio = new Audio('/notification.mp3');
        audio.play().catch(() => console.log('Could not play sound'));
        
        toast.success('New Order!', {
          description: `Order ${data.order.orderCode}`,
          duration: 5000,
        });
        
        queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] });
        queryClient.invalidateQueries({ queryKey: ['kitchen-stats'] });
      });

      // Listen for bulk updates
      socket.on('bulk_orders_updated', (data) => {
        console.log('🔔 Bulk orders updated:', data);
        toast.info(`${data.count} orders updated to ${data.status}`);
        queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] });
        queryClient.invalidateQueries({ queryKey: ['kitchen-stats'] });
      });
    }

    return () => {
      if (socket) {
        socket.off('order_status_updated');
        socket.off('new_order');
        socket.off('bulk_orders_updated');
      }
    };
  }, [queryClient]);

  const { data: orders, isLoading } = useQuery({
    queryKey: ['kitchen-orders', selectedStatus],
    queryFn: () => 
      selectedStatus === 'all' 
        ? kitchenService.getActiveOrders() 
        : kitchenService.getOrdersByStatus(selectedStatus),
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  const { data: stats } = useQuery({
    queryKey: ['kitchen-stats'],
    queryFn: kitchenService.getStats,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: waitTime } = useQuery({
    queryKey: ['kitchen-wait-time'],
    queryFn: kitchenService.getWaitTime,
    refetchInterval: 30000,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: string }) =>
      kitchenService.updateStatus(orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] });
      queryClient.invalidateQueries({ queryKey: ['kitchen-stats'] });
      toast.success('Order status updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update status');
    },
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: ({ orderIds, status }: { orderIds: string[]; status: string }) =>
      kitchenService.bulkUpdateStatus(orderIds, status),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] });
      queryClient.invalidateQueries({ queryKey: ['kitchen-stats'] });
      setSelectedOrders(new Set());
      toast.success(`${data.results.success.length} orders updated successfully`);
      if (data.results.failed.length > 0) {
        toast.warning(`${data.results.failed.length} orders failed to update`);
      }
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to bulk update');
    },
  });

  const handleStatusChange = (order: Order, newStatus: string) => {
    updateStatusMutation.mutate({ 
      orderId: order._id || order.id!, 
      status: newStatus 
    });
  };

  const handleBulkUpdate = (orderIds: string[], status: string) => {
    if (orderIds.length === 0) {
      toast.warning('No orders selected');
      return;
    }
    bulkUpdateMutation.mutate({ orderIds, status });
  };

  const toggleOrderSelection = (orderId: string) => {
    const newSelected = new Set(selectedOrders);
    if (newSelected.has(orderId)) {
      newSelected.delete(orderId);
    } else {
      newSelected.add(orderId);
    }
    setSelectedOrders(newSelected);
  };

  const selectAllInGroup = (groupOrders: Order[]) => {
    const newSelected = new Set(selectedOrders);
    groupOrders.forEach(order => {
      const id = order._id || order.id!;
      newSelected.add(id);
    });
    setSelectedOrders(newSelected);
  };

  const deselectAllInGroup = (groupOrders: Order[]) => {
    const newSelected = new Set(selectedOrders);
    groupOrders.forEach(order => {
      const id = order._id || order.id!;
      newSelected.delete(id);
    });
    setSelectedOrders(newSelected);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Confirmed': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Preparing': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'Ready': return 'bg-green-100 text-green-800 border-green-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getWaitingTime = (createdAt: string) => {
    const now = new Date();
    const created = new Date(createdAt);
    const diffMinutes = Math.floor((now.getTime() - created.getTime()) / 60000);
    return diffMinutes;
  };

  const getMealTypeLabel = (mealType?: string) => {
    if (mealType === 'breakfast') return '🌅 Sáng';
    if (mealType === 'lunch') return '🍱 Trưa';
    return '';
  };

  const getMealTypeColor = (mealType?: string) => {
    if (mealType === 'breakfast') return 'bg-orange-50 border-orange-300 text-orange-800';
    if (mealType === 'lunch') return 'bg-green-50 border-green-300 text-green-800';
    return 'bg-gray-50 border-gray-300 text-gray-800';
  };

  const formatPickupDate = (dateString?: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  // Smart grouping and sorting
  const groupedOrders = useMemo(() => {
    const filtered = orders || [];
    
    // Sort orders by priority
    const sorted = [...filtered].sort((a, b) => {
      // Priority 1: Urgent orders first (>15 minutes waiting)
      const aUrgent = getWaitingTime(a.createdAt!) > 15;
      const bUrgent = getWaitingTime(b.createdAt!) > 15;
      if (aUrgent !== bUrgent) return aUrgent ? -1 : 1;
      
      // Priority 2: By pickup slot time
      const aSlot = typeof a.pickupSlot === 'object' ? a.pickupSlot : null;
      const bSlot = typeof b.pickupSlot === 'object' ? b.pickupSlot : null;
      const aTime = aSlot?.startTime || '';
      const bTime = bSlot?.startTime || '';
      if (aTime !== bTime) return aTime.localeCompare(bTime);
      
      // Priority 3: FIFO within same slot
      return new Date(a.createdAt!).getTime() - new Date(b.createdAt!).getTime();
    });

    // Group by time slot
    const groups: GroupedOrders[] = [];
    const groupMap = new Map<string, Order[]>();

    sorted.forEach(order => {
      const slot = typeof order.pickupSlot === 'object' ? order.pickupSlot : null;
      const slotId = slot?._id || slot?.id || 'no-slot';
      
      if (!groupMap.has(slotId)) {
        groupMap.set(slotId, []);
      }
      groupMap.get(slotId)!.push(order);
    });

    groupMap.forEach((groupOrders, slotId) => {
      const firstOrder = groupOrders[0];
      const slot = typeof firstOrder.pickupSlot === 'object' ? firstOrder.pickupSlot : null;
      
      groups.push({
        slotId,
        slotName: slot?.name || 'Chưa có ca',
        startTime: slot?.startTime || '',
        endTime: slot?.endTime || '',
        mealType: firstOrder.mealType || '',
        orders: groupOrders,
      });
    });

    return groups;
  }, [orders]);

  return (
    <div className={`${isFullScreen ? 'fixed inset-0 z-50 bg-gray-50 overflow-auto' : ''} p-6 bg-gray-50 min-h-screen`}>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className={`${isFullScreen ? 'text-4xl' : 'text-3xl'} font-bold text-gray-900 flex items-center gap-2`}>
              <ChefHat className={`${isFullScreen ? 'w-10 h-10' : 'w-8 h-8'}`} />
              Kitchen Display System
            </h1>
            <p className="text-gray-600 mt-1">Real-time order management</p>
          </div>
          
          <div className="flex items-center gap-4">
            {waitTime && (
              <div className="text-right">
                <div className="text-sm text-gray-600">Wait Time</div>
                <div className="text-2xl font-bold text-orange-600">
                  {waitTime.estimatedTime}
                </div>
                <div className="text-xs text-gray-500">{waitTime.activeOrders} orders</div>
              </div>
            )}
            <button
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="p-3 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-100 transition"
              title={isFullScreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              {isFullScreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
            <div className="text-blue-600 text-sm font-medium">New Orders</div>
            <div className="text-3xl font-bold text-blue-900">{stats.confirmed}</div>
          </div>
          
          <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-4">
            <div className="text-yellow-600 text-sm font-medium">Preparing</div>
            <div className="text-3xl font-bold text-yellow-900">{stats.preparing}</div>
          </div>
          
          <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
            <div className="text-green-600 text-sm font-medium">Ready</div>
            <div className="text-3xl font-bold text-green-900">{stats.ready}</div>
          </div>
          
          <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
            <div className="text-purple-600 text-sm font-medium">Completed Today</div>
            <div className="text-3xl font-bold text-purple-900">{stats.completedToday}</div>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6">
        {['all', 'Confirmed', 'Preparing', 'Ready'].map((status) => (
          <button
            key={status}
            onClick={() => setSelectedStatus(status as any)}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              selectedStatus === status
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            {status === 'all' ? 'All Orders' : status}
          </button>
        ))}
        {selectedOrders.size > 0 && (
          <div className="ml-auto flex items-center gap-2">
            <span className="text-sm text-gray-600 flex items-center gap-1">
              <Users className="w-4 h-4" />
              {selectedOrders.size} selected
            </span>
            <button
              onClick={() => setSelectedOrders(new Set())}
              className="px-3 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 text-sm"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Compact Table View */}
      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Loading orders...</div>
      ) : groupedOrders.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border-2 border-dashed border-gray-300">
          <ChefHat className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No orders to display</p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedOrders.map((group) => {
            const groupOrderIds = group.orders.map(o => o._id || o.id!);
            const allSelected = groupOrderIds.every(id => selectedOrders.has(id));
            const someSelected = groupOrderIds.some(id => selectedOrders.has(id)) && !allSelected;
            const selectedInGroup = group.orders.filter(o => selectedOrders.has(o._id || o.id!));

            return (
              <div key={group.slotId} className="bg-white rounded-lg shadow-lg border-2 border-gray-200 overflow-hidden">
                {/* Group Header */}
                <div className={`p-4 border-b-2 ${getMealTypeColor(group.mealType)}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div>
                        <div className="text-lg font-bold">
                          {getMealTypeLabel(group.mealType)} • Ca {group.slotName}
                        </div>
                        <div className="text-sm opacity-80">
                          🕐 {group.startTime} - {group.endTime} • {group.orders.length} đơn
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        ref={(el) => el && (el.indeterminate = someSelected)}
                        onChange={() => {
                          if (allSelected) {
                            deselectAllInGroup(group.orders);
                          } else {
                            selectAllInGroup(group.orders);
                          }
                        }}
                        className="w-5 h-5 rounded border-2"
                      />
                      {selectedInGroup.length > 0 && (
                        <>
                          {selectedInGroup.every(o => o.orderStatus === 'Confirmed') && (
                            <button
                              onClick={() => handleBulkUpdate(selectedInGroup.map(o => o._id || o.id!), 'Preparing')}
                              disabled={bulkUpdateMutation.isPending}
                              className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 font-medium text-sm flex items-center gap-2 disabled:opacity-50"
                            >
                              <Play className="w-4 h-4" />
                              Bắt đầu ({selectedInGroup.length})
                            </button>
                          )}
                          {selectedInGroup.every(o => o.orderStatus === 'Preparing') && (
                            <button
                              onClick={() => handleBulkUpdate(selectedInGroup.map(o => o._id || o.id!), 'Ready')}
                              disabled={bulkUpdateMutation.isPending}
                              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium text-sm flex items-center gap-2 disabled:opacity-50"
                            >
                              <CheckCircle className="w-4 h-4" />
                              Hoàn thành ({selectedInGroup.length})
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Orders Table */}
                <div className="overflow-x-auto">
                  <table className={`w-full ${isFullScreen ? 'text-base' : 'text-sm'}`}>
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3 text-left w-12"></th>
                        <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-600">Order</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-600">Customer</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-600">Items</th>
                        <th className="px-4 py-3 text-right font-medium text-gray-600">Total</th>
                        <th className="px-4 py-3 text-center font-medium text-gray-600">Wait</th>
                        <th className="px-4 py-3 text-right font-medium text-gray-600">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {group.orders.map((order) => {
                        const waitingMinutes = getWaitingTime(order.createdAt!);
                        const isUrgent = waitingMinutes > 15;
                        const orderId = order._id || order.id!;
                        const isSelected = selectedOrders.has(orderId);

                        return (
                          <tr
                            key={orderId}
                            className={`${isUrgent ? 'bg-red-50' : ''} ${isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'} transition`}
                          >
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleOrderSelection(orderId)}
                                className="w-4 h-4 rounded border-2"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(order.orderStatus)}`}>
                                {order.orderStatus}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-gray-900">{order.orderCode}</div>
                              {order.pickupDate && (
                                <div className="text-xs text-gray-500">📅 {formatPickupDate(order.pickupDate)}</div>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-900">{order.userId.fullName}</div>
                              {order.userId.phone && (
                                <div className="text-xs text-gray-500">{order.userId.phone}</div>
                              )}
                              {order.tableNumber && (
                                <div className="text-xs font-medium text-purple-600">Table {order.tableNumber}</div>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="text-gray-700">
                                {order.items.map((item, idx) => (
                                  <div key={idx} className="text-xs">
                                    <span className="font-semibold">{item.quantity}x</span> {item.productName}
                                  </div>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="font-bold text-gray-900">{formatCurrency(order.totalAmount)}</div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className={`flex items-center justify-center gap-1 font-medium ${isUrgent ? 'text-red-600' : 'text-gray-600'}`}>
                                {isUrgent && <AlertCircle className="w-4 h-4 animate-pulse" />}
                                <Clock className="w-4 h-4" />
                                {waitingMinutes}m
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {order.orderStatus === 'Confirmed' && (
                                <button
                                  onClick={() => handleStatusChange(order, 'Preparing')}
                                  disabled={updateStatusMutation.isPending}
                                  className="px-3 py-1.5 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 font-medium text-xs disabled:opacity-50"
                                >
                                  Start
                                </button>
                              )}
                              {order.orderStatus === 'Preparing' && (
                                <button
                                  onClick={() => handleStatusChange(order, 'Ready')}
                                  disabled={updateStatusMutation.isPending}
                                  className="px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium text-xs disabled:opacity-50"
                                >
                                  Ready
                                </button>
                              )}
                              {order.orderStatus === 'Ready' && (
                                <span className="text-xs font-bold text-green-600">✓ Ready</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default KitchenPage;
