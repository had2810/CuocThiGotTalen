import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Mail, Calendar, Award, ShoppingBag, Bell, User } from 'lucide-react';
import { userService } from '@/services/userService';
import type { OrderItem } from '@/types/user';

const UserDetailPage = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'info' | 'loyalty' | 'orders'>('info');

  // Fetch user data
  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => userService.getUserById(userId!),
    enabled: !!userId,
  });

  // Fetch loyalty history (for future use)
  useQuery({
    queryKey: ['loyalty-history', userId],
    queryFn: () => userService.getLoyaltyHistory(userId!, 1, 100),
    enabled: !!userId && activeTab === 'loyalty',
  });

  // Fetch orders
  const { data: ordersData } = useQuery({
    queryKey: ['user-orders', userId],
    queryFn: () => userService.getUserOrders(userId!, 1, 50),
    enabled: !!userId && activeTab === 'orders',
  });

  if (userLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">Không tìm thấy thông tin user</p>
        <button onClick={() => navigate('/users')} className="mt-4 text-blue-600 hover:underline">
          Quay lại danh sách
        </button>
      </div>
    );
  }

  const orders = ordersData?.items || [];
  const deliveredOrders = orders.filter((o) => o.orderStatus === 'Delivered');

  // Calculate total points earned from orders
  deliveredOrders.reduce((sum, order) => {
    return sum + Math.floor(order.totalAmount / 1000);
  }, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/users')}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Chi tiết tài khoản</h1>
      </div>

      {/* User Info Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-start gap-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-3xl font-bold">
            {user.fullName?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {user.fullName || 'Chưa cập nhật tên'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-center gap-2 text-gray-600">
                <Mail className="w-4 h-4" />
                <span className="text-sm">{user.email}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <Calendar className="w-4 h-4" />
                <span className="text-sm">
                  Tham gia: {new Date(user.createdAt).toLocaleDateString('vi-VN')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-orange-500" />
                <span className="text-sm font-semibold text-orange-600">
                  {user.loyaltyPoints.toLocaleString('vi-VN')} điểm tích lũy
                </span>
              </div>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4" />
                <span
                  className={`px-2 py-1 text-xs font-medium rounded-full ${
                    user.status === 'active'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {user.status === 'active' ? 'Hoạt động' : 'Vô hiệu hóa'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-8">
          <button
            onClick={() => setActiveTab('info')}
            className={`pb-3 px-1 border-b-2 font-medium text-sm transition ${
              activeTab === 'info'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Thông tin
          </button>
          <button
            onClick={() => setActiveTab('loyalty')}
            className={`pb-3 px-1 border-b-2 font-medium text-sm transition ${
              activeTab === 'loyalty'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Lịch sử điểm tích lũy
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`pb-3 px-1 border-b-2 font-medium text-sm transition ${
              activeTab === 'orders'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Đơn hàng
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'info' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold mb-4">Thông tin cá nhân</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-500">Họ và tên</label>
              <p className="text-gray-900 font-medium">{user.fullName || 'Chưa cập nhật'}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">Email</label>
              <p className="text-gray-900 font-medium">{user.email}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">Trạng thái tài khoản</label>
              <p className="text-gray-900 font-medium">
                {user.active ? 'Đã kích hoạt' : 'Chưa kích hoạt'}
              </p>
            </div>
            <div>
              <label className="text-sm text-gray-500">Điểm tích lũy hiện tại</label>
              <p className="text-orange-600 font-bold text-lg">
                {user.loyaltyPoints.toLocaleString('vi-VN')} điểm
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'loyalty' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b">
            <h3 className="text-lg font-semibold">Lịch sử điểm tích lũy</h3>
            <p className="text-sm text-gray-500 mt-1">
              Số dư hiện tại: {user.loyaltyPoints.toLocaleString('vi-VN')} điểm
            </p>
            <p className="text-xs text-gray-400 mt-1">
              ({deliveredOrders.length} đơn hàng đã hoàn thành)
            </p>
          </div>
          <div className="divide-y divide-gray-200">
            {!user.pointsHistory || user.pointsHistory.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Bell className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <div>
                  <p className="mb-2">Chưa có lịch sử điểm tích lũy</p>
                  <p className="text-xs text-gray-400">
                    Điểm hiện tại ({user.loyaltyPoints}) có thể được cộng trước khi hệ thống ghi lịch sử
                  </p>
                </div>
              </div>
            ) : (
              user.pointsHistory
                .slice()
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .map((item) => {
                  const isPositive = item.points > 0 || item.type === 'earn' || item.type === 'admin_add';
                  const icon = isPositive ? '+' : '';
                  const colorClass = isPositive ? 'text-green-600' : 'text-red-600';
                  
                  return (
                    <div key={item._id} className="p-4 hover:bg-gray-50 transition">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Award className={`w-4 h-4 ${isPositive ? 'text-green-500' : 'text-red-500'}`} />
                            <h4 className="font-medium text-gray-900">{item.description}</h4>
                          </div>
                          {item.orderId && (
                            <p className="text-xs text-gray-500 mb-1">
                              Mã đơn: {item.orderId}
                            </p>
                          )}
                          <p className="text-xs text-gray-400">
                            {new Date(item.createdAt).toLocaleString('vi-VN')}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`text-lg font-bold ${colorClass}`}>
                            {icon}{Math.abs(item.points)}
                          </span>
                          <p className="text-xs text-gray-500">điểm</p>
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b">
            <h3 className="text-lg font-semibold">Đơn hàng</h3>
            <p className="text-sm text-gray-500 mt-1">
              Tổng {orders.length} đơn hàng · {deliveredOrders.length} đã giao thành công
            </p>
          </div>
          <div className="divide-y divide-gray-200">
            {orders.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <ShoppingBag className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>Chưa có đơn hàng nào</p>
              </div>
            ) : (
              orders.map((order: OrderItem) => {
                const points = order.orderStatus === 'Delivered' 
                  ? Math.floor(order.totalAmount / 1000) 
                  : 0;
                
                return (
                  <div key={order.id || order._id} className="p-4 hover:bg-gray-50 transition">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h4 className="font-medium text-gray-900">{order.orderCode}</h4>
                        <p className="text-sm text-gray-500">
                          {new Date(order.createdAt).toLocaleString('vi-VN')}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            order.orderStatus === 'Delivered'
                              ? 'bg-green-100 text-green-800'
                              : order.orderStatus === 'Cancelled'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {order.orderStatus}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-600">
                        {order.items.length} sản phẩm
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="text-sm font-semibold text-gray-900">
                            {order.totalAmount.toLocaleString('vi-VN')}đ
                          </div>
                          {points > 0 && (
                            <div className="text-xs text-green-600">
                              +{points} điểm
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDetailPage;