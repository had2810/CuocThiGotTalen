import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, ChefHat, CheckCircle, Play, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { kitchenService } from '@/services/kitchenService';
import { socketService } from '@/services/socketService';
import type { Order } from '@/types';
import { formatCurrency } from '@/lib/utils';

const KitchenPage = () => {
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'Confirmed' | 'Preparing' | 'Ready'>('all');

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
    }

    return () => {
      if (socket) {
        socket.off('order_status_updated');
        socket.off('new_order');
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

  const handleStatusChange = (order: Order, newStatus: string) => {
    updateStatusMutation.mutate({ 
      orderId: order._id || order.id!, 
      status: newStatus 
    });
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

  const filteredOrders = orders || [];

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <ChefHat className="w-8 h-8" />
              Kitchen Display System
            </h1>
            <p className="text-gray-600 mt-1">Real-time order management for kitchen</p>
          </div>
          
          {waitTime && (
            <div className="text-right">
              <div className="text-sm text-gray-600">Estimated Wait Time</div>
              <div className="text-2xl font-bold text-orange-600">
                {waitTime.estimatedTime}
              </div>
              <div className="text-xs text-gray-500">{waitTime.activeOrders} orders in queue</div>
            </div>
          )}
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
      </div>

      {/* Orders Grid */}
      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Loading orders...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border-2 border-dashed border-gray-300">
          <ChefHat className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No orders to display</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredOrders.map((order) => {
            const waitingMinutes = getWaitingTime(order.createdAt!);
            const isUrgent = waitingMinutes > 15;

            return (
              <div
                key={order._id || order.id}
                className={`bg-white rounded-lg shadow-lg border-4 ${
                  isUrgent ? 'border-red-400' : 'border-gray-200'
                } p-6 relative`}
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="text-2xl font-bold text-gray-900">
                      {order.orderCode}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      {order.userId.fullName}
                      {order.userId.phone && ` • ${order.userId.phone}`}
                    </div>
                    {order.tableNumber && (
                      <div className="text-sm font-medium text-purple-600 mt-1">
                        Table: {order.tableNumber}
                      </div>
                    )}
                  </div>
                  
                  <div className="text-right">
                    <div className={`flex items-center gap-1 text-sm font-medium ${
                      isUrgent ? 'text-red-600' : 'text-gray-600'
                    }`}>
                      <Clock className="w-4 h-4" />
                      {waitingMinutes}m
                    </div>
                  </div>
                </div>

                {/* Status Badge */}
                <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border-2 mb-4 ${
                  getStatusColor(order.orderStatus)
                }`}>
                  {order.orderStatus}
                </div>

                {/* Items */}
                <div className="space-y-2 mb-4">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="font-medium">
                        {item.quantity}x {item.productName}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Total */}
                <div className="border-t pt-3 mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Total:</span>
                    <span className="text-xl font-bold text-gray-900">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  {order.orderStatus === 'Confirmed' && (
                    <button
                      onClick={() => handleStatusChange(order, 'Preparing')}
                      disabled={updateStatusMutation.isPending}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 font-medium disabled:opacity-50"
                    >
                      <Play className="w-4 h-4" />
                      Start Preparing
                    </button>
                  )}
                  
                  {order.orderStatus === 'Preparing' && (
                    <button
                      onClick={() => handleStatusChange(order, 'Ready')}
                      disabled={updateStatusMutation.isPending}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Mark Ready
                    </button>
                  )}
                  
                  {order.orderStatus === 'Ready' && (
                    <div className="flex-1 bg-green-50 border-2 border-green-600 rounded-lg p-3 text-center">
                      <div className="text-green-800 font-bold">Ready for Pickup</div>
                    </div>
                  )}
                </div>

                {/* Urgent Indicator */}
                {isUrgent && (
                  <div className="absolute top-2 right-2">
                    <AlertCircle className="w-6 h-6 text-red-600 animate-pulse" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default KitchenPage;
