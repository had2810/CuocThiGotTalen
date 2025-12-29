import { X } from 'lucide-react';
import type { Order } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';

interface OrderDetailDialogProps {
  open: boolean;
  onClose: () => void;
  order: Order | null;
}

export default function OrderDetailDialog({ open, onClose, order }: OrderDetailDialogProps) {
  if (!open || !order) return null;

  const user = typeof order.userId === 'object' ? order.userId : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Dialog */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Chi tiết đơn hàng</h2>
            <p className="text-sm text-gray-500 mt-1">Mã: {order.orderCode}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Customer Info */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Thông tin khách hàng</h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Họ tên:</span>
                <span className="font-medium">{user?.fullName || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Email:</span>
                <span className="font-medium">{user?.email || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Pickup/Delivery Info */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">
              {order.pickupMethod === 'dine-in' ? 'Thông tin ăn tại chỗ' : 
               order.pickupMethod === 'pickup' ? 'Thông tin nhận hàng' : 
               'Thông tin giao hàng'}
            </h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Phương thức:</span>
                <span className="font-medium">
                  {order.pickupMethod === 'dine-in' ? '🍽️ Ăn tại chỗ' : 
                   order.pickupMethod === 'pickup' ? '🥡 Tự lấy' : 
                   '🚚 Giao hàng'}
                </span>
              </div>
              
              {order.pickupDate && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Ngày nhận:</span>
                  <span className="font-medium">
                    📅 {new Date(order.pickupDate).toLocaleDateString('vi-VN', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </span>
                </div>
              )}
              
              {order.mealType && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Bữa ăn:</span>
                  <span className={`font-medium px-3 py-1 rounded-full ${
                    order.mealType === 'breakfast' 
                      ? 'bg-orange-100 text-orange-800' 
                      : 'bg-green-100 text-green-800'
                  }`}>
                    {order.mealType === 'breakfast' ? '🌅 Bữa Sáng' : '🍱 Bữa Trưa'}
                  </span>
                </div>
              )}
              
              {order.pickupSlot && typeof order.pickupSlot === 'object' && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Ca nhận:</span>
                  <span className="font-medium">
                    🕐 {order.pickupSlot.name || ''} ({order.pickupSlot.startTime} - {order.pickupSlot.endTime})
                  </span>
                </div>
              )}
              
              {order.tableNumber && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Số bàn:</span>
                  <span className="font-bold text-purple-600">🪑 Bàn {order.tableNumber}</span>
                </div>
              )}
              
              {order.deliveryInfo?.address && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Địa chỉ:</span>
                  <span className="font-medium text-right">
                    {order.deliveryInfo.address}
                  </span>
                </div>
              )}
              
              {order.note && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Ghi chú:</span>
                  <span className="font-medium text-right">{order.note}</span>
                </div>
              )}
            </div>
          </div>

          {/* Order Items */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Sản phẩm</h3>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Sản phẩm
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                      SL
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      Đơn giá
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      Thành tiền
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {order.items?.map((item, index) => {
                    const product = typeof item.productId === 'object' ? item.productId : null;
                    return (
                      <tr key={index}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {product?.images?.[0] && (
                              <img
                                src={product.images[0]}
                                alt={product.name}
                                className="w-12 h-12 rounded object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src =
                                    'https://via.placeholder.com/48';
                                }}
                              />
                            )}
                            <div>
                              <div className="font-medium text-gray-900">
                                {product?.name || item.productName || 'N/A'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">{item.quantity}</td>
                        <td className="px-4 py-3 text-right">
                          {formatCurrency(item.price)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium">
                          {formatCurrency(item.price * item.quantity)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment Summary */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Thanh toán</h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Phương thức:</span>
                <span className="font-medium">
                  {order.paymentMethod === 'MoMo' ? 'MoMo' : 'Tiền mặt (COD)'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Trạng thái:</span>
                <span
                  className={`font-medium ${
                    order.paymentStatus === 'Paid'
                      ? 'text-green-600'
                      : order.paymentStatus === 'Failed'
                      ? 'text-red-600'
                      : 'text-yellow-600'
                  }`}
                >
                  {order.paymentStatus === 'Paid'
                    ? 'Đã thanh toán'
                    : order.paymentStatus === 'Failed'
                    ? 'Thất bại'
                    : 'Chờ thanh toán'}
                </span>
              </div>
              
              <div className="border-t pt-2 mt-2 space-y-2">
                {/* Subtotal */}
                {order.subtotal && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tạm tính:</span>
                    <span className="font-medium">{formatCurrency(order.subtotal)}</span>
                  </div>
                )}
                
                {/* Coupon Discount */}
                {order.couponCode && order.couponDiscount && order.couponDiscount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-green-600 flex items-center gap-1">
                      <span>🎫</span>
                      <span>Mã giảm giá ({order.couponCode}):</span>
                    </span>
                    <span className="font-medium text-green-600">
                      -{formatCurrency(order.couponDiscount)}
                    </span>
                  </div>
                )}
                
                {/* Points Discount */}
                {order.pointsUsed && order.pointsUsed > 0 && (
                  <div className="flex justify-between">
                    <span className="text-blue-600 flex items-center gap-1">
                      <span>⭐</span>
                      <span>Điểm tích lũy ({order.pointsUsed} điểm):</span>
                    </span>
                    <span className="font-medium text-blue-600">
                      -{formatCurrency(order.pointsDiscount || order.pointsUsed)}
                    </span>
                  </div>
                )}
                
                {/* Total */}
                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>Tổng cộng:</span>
                  <span className="text-blue-600">{formatCurrency(order.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Status Timeline */}
          {order.statusLog && order.statusLog.length > 0 && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">Lịch sử trạng thái</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="space-y-3">
                  {order.statusLog.map((log: any, index: number) => (
                    <div key={index} className="flex items-start gap-3 relative">
                      {index < order.statusLog!.length - 1 && (
                        <div className="absolute left-2 top-8 bottom-0 w-0.5 bg-gray-300" />
                      )}
                      <div className={`w-5 h-5 rounded-full flex-shrink-0 z-10 ${
                        log.status === 'Delivered' ? 'bg-green-500' :
                        log.status === 'Ready' ? 'bg-green-400' :
                        log.status === 'Preparing' ? 'bg-yellow-500' :
                        log.status === 'Confirmed' ? 'bg-blue-500' :
                        log.status === 'Cancelled' ? 'bg-red-500' :
                        'bg-gray-400'
                      }`} />
                      <div className="flex-1 pb-3">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-gray-900">
                            {log.status === 'Pending' ? 'Chờ xác nhận' :
                             log.status === 'Confirmed' ? 'Đã xác nhận' :
                             log.status === 'Preparing' ? 'Đang chuẩn bị' :
                             log.status === 'Ready' ? 'Sẵn sàng' :
                             log.status === 'Delivered' ? 'Đã giao' :
                             log.status === 'Cancelled' ? 'Đã hủy' :
                             log.status}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(log.time).toLocaleString('vi-VN')}
                          </span>
                        </div>
                        {log.note && (
                          <p className="text-sm text-gray-600 mt-1">{log.note}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Timeline */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Thời gian</h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Ngày đặt:</span>
                <span className="font-medium">{formatDate(order.createdAt!)}</span>
              </div>
              {order.readyAt && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Hoàn thành:</span>
                  <span className="font-medium">{formatDate(order.readyAt)}</span>
                </div>
              )}
              {order.deliveredAt && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Đã giao:</span>
                  <span className="font-medium">{formatDate(order.deliveredAt)}</span>
                </div>
              )}
              {order.updatedAt && order.updatedAt !== order.createdAt && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Cập nhật cuối:</span>
                  <span className="font-medium">{formatDate(order.updatedAt)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t sticky bottom-0 bg-white">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
