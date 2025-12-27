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

          {/* Delivery Info */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Thông tin giao hàng</h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Địa chỉ:</span>
                <span className="font-medium text-right">
                  {order.deliveryInfo?.address || 'N/A'}
                </span>
              </div>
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

          {/* Timeline */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Thời gian</h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Ngày đặt:</span>
                <span className="font-medium">{formatDate(order.createdAt!)}</span>
              </div>
              {order.updatedAt && order.updatedAt !== order.createdAt && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Cập nhật:</span>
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
