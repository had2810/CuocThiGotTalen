import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, ChefHat, Package, Clock, User } from 'lucide-react';
import { orderService } from '@/services/orderService';
import { formatCurrency } from '@/lib/utils';

export default function PreOrdersPage() {
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    // Mặc định chọn ngày mai (vì hôm nay thường đã chuẩn bị rồi)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });

  // Fetch all orders
  const { data: ordersData, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => orderService.getAll(),
  });

  const orders = Array.isArray(ordersData) ? ordersData : ordersData?.items || [];

  // Filter orders by selected date
  const ordersForDate = useMemo(() => {
    return orders.filter((order: any) => {
      if (!order.pickupDate) return false;
      const orderDate = new Date(order.pickupDate).toISOString().split('T')[0];
      
      // Chỉ hiển thị đơn đã thanh toán VÀ đang trong trạng thái cần chuẩn bị
      // Loại trừ: Pending (chưa xác nhận), Delivered (đã giao), Cancelled (đã hủy)
      const validStatuses = ['Confirmed', 'Preparing', 'Ready'];
      
      return orderDate === selectedDate && 
             order.paymentStatus === 'Paid' && 
             validStatuses.includes(order.orderStatus);
    });
  }, [orders, selectedDate]);

  // Calculate statistics
  const stats = useMemo(() => {
    const totalOrders = ordersForDate.length;
    
    // Count items by product
    const itemsByProduct: Record<string, { name: string; quantity: number; slot: string }> = {};
    const ordersBySlot: Record<string, number> = {};
    
    ordersForDate.forEach((order: any) => {
      const slotName = order.pickupSlot?.name || 'Không rõ';
      ordersBySlot[slotName] = (ordersBySlot[slotName] || 0) + 1;
      
      order.items?.forEach((item: any) => {
        const productName = item.productId?.name || item.productName || 'Không rõ';
        const key = `${productName}_${slotName}`;
        
        if (!itemsByProduct[key]) {
          itemsByProduct[key] = {
            name: productName,
            quantity: 0,
            slot: slotName,
          };
        }
        itemsByProduct[key].quantity += item.quantity;
      });
    });

    const productList = Object.values(itemsByProduct).sort((a, b) => 
      a.slot.localeCompare(b.slot) || b.quantity - a.quantity
    );

    return {
      totalOrders,
      ordersBySlot,
      productList,
    };
  }, [ordersForDate]);

  // Get available dates - CHỈ HÔM NAY VÀ NGÀY MAI
  const availableDates = useMemo(() => {
    const dates = [];
    const today = new Date();
    
    // Hôm nay
    dates.push({
      value: today.toISOString().split('T')[0],
      label: 'Hôm nay',
      shortLabel: new Date(today).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
      isToday: true,
    });
    
    // Ngày mai
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    dates.push({
      value: tomorrow.toISOString().split('T')[0],
      label: 'Ngày mai',
      shortLabel: new Date(tomorrow).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
      isToday: false,
    });
    
    return dates;
  }, []);

  if (isLoading) {
    return <div className="text-center py-12 text-gray-500">Đang tải...</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Date Selector */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              Chọn ngày chuẩn bị món
            </h2>
            <p className="text-sm text-gray-600 mt-1">Chỉ hiển thị đơn hôm nay và ngày mai để bếp chuẩn bị</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4 max-w-md">
          {availableDates.map((date) => (
            <button
              key={date.value}
              onClick={() => setSelectedDate(date.value)}
              className={`p-4 rounded-xl border-2 transition-all ${
                selectedDate === date.value
                  ? 'bg-gradient-to-br from-orange-500 to-orange-600 text-white border-orange-600 shadow-lg scale-105'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-orange-300 hover:bg-orange-50'
              }`}
            >
              <div className="flex flex-col items-center gap-2">
                <div className={`text-xs font-semibold uppercase tracking-wide ${
                  selectedDate === date.value ? 'text-orange-100' : 'text-gray-500'
                }`}>
                  {date.label}
                </div>
                <div className="text-2xl font-bold">{date.shortLabel}</div>
                {date.isToday && (
                  <div className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    selectedDate === date.value 
                      ? 'bg-orange-400 text-white' 
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    📍 Hôm nay
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
        
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800 flex items-center gap-2">
            <ChefHat className="w-4 h-4" />
            <span>
              <strong>Lưu ý:</strong> Trang này chỉ hiển thị đơn đã đặt trước của hôm nay và ngày mai. 
              Các đơn đặt xa hơn vui lòng xem ở trang "Tất cả đơn hàng".
            </span>
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <div className="text-sm text-gray-600">Tổng đơn hàng</div>
              <div className="text-2xl font-bold text-gray-900">{stats.totalOrders}</div>
            </div>
          </div>
        </div>

        {Object.entries(stats.ordersBySlot).map(([slot, count]) => (
          <div key={slot} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <Clock className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <div className="text-sm text-gray-600">Ca {slot}</div>
                <div className="text-2xl font-bold text-gray-900">{count} đơn</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Product Preparation List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-orange-600" />
            Danh sách món cần chuẩn bị
          </h2>
        </div>
        
        {stats.productList.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            Chưa có đơn hàng nào cho ngày này
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Ca
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Tên món
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Số lượng
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {stats.productList.map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {item.slot}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{item.name}</div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="text-lg font-bold text-orange-600">{item.quantity}</span>
                      <span className="text-sm text-gray-500 ml-1">phần</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Orders List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <User className="w-5 h-5 text-gray-600" />
            Chi tiết đơn hàng
          </h2>
        </div>
        
        {ordersForDate.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            Chưa có đơn hàng nào cho ngày này
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Mã đơn
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Khách hàng
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Ca nhận
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Món ăn
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Tổng tiền
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {ordersForDate.map((order: any) => {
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
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {order.pickupSlot?.name || 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600">
                          {order.items?.map((item: any, idx: number) => (
                            <div key={idx}>
                              {item.productId?.name || item.productName} x{item.quantity}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="font-medium text-gray-900">
                          {formatCurrency(order.totalAmount)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
