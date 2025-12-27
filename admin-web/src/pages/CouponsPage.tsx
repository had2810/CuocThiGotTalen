import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Search, Plus, Edit2, Trash2, Power, PowerOff, Calendar, Tag } from 'lucide-react';
import { couponService } from '@/services/couponService';
import { toast } from 'sonner';
import CouponDialog from '@/components/coupons/CouponDialog';
import type { Coupon } from '@/types/coupon';

const CouponsPage = () => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState<Coupon | null>(null);
  const limit = 20;

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['coupons', page, statusFilter],
    queryFn: () => couponService.getCoupons(page, limit, { 
      isActive: statusFilter ? statusFilter === 'active' : undefined 
    }),
    staleTime: 30000,
  });

  const deleteMutation = useMutation({
    mutationFn: couponService.deleteCoupon,
    onSuccess: () => {
      toast.success('Đã xóa mã giảm giá');
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi khi xóa mã giảm giá');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: couponService.toggleCouponStatus,
    onSuccess: () => {
      toast.success('Đã cập nhật trạng thái');
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi khi cập nhật trạng thái');
    },
  });

  const coupons = data?.items || [];
  const totalPages = Math.ceil((data?.total || 0) / limit);

  const filteredCoupons = coupons.filter((coupon) => {
    const searchLower = search.toLowerCase();
    return (
      coupon.code?.toLowerCase().includes(searchLower) ||
      coupon.description?.toLowerCase().includes(searchLower)
    );
  });

  const handleEdit = (coupon: Coupon) => {
    setSelectedCoupon(coupon);
    setDialogOpen(true);
  };

  const handleDelete = (couponId: string) => {
    if (window.confirm('Bạn có chắc muốn xóa mã giảm giá này?')) {
      deleteMutation.mutate(couponId);
    }
  };

  const handleToggle = (couponId: string) => {
    toggleMutation.mutate(couponId);
  };

  const getDiscountDisplay = (coupon: Coupon) => {
    if (coupon.discountType === 'percentage') {
      return `${coupon.discountValue}%${coupon.maxDiscountAmount ? ` (tối đa ${coupon.maxDiscountAmount.toLocaleString('vi-VN')}đ)` : ''}`;
    }
    return `${coupon.discountValue.toLocaleString('vi-VN')}đ`;
  };

  const isExpired = (coupon: Coupon) => {
    return new Date() > new Date(coupon.endDate);
  };

  const isNotStarted = (coupon: Coupon) => {
    return new Date() < new Date(coupon.startDate);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý mã giảm giá</h1>
          <p className="text-sm text-gray-500 mt-1">Tạo và quản lý các mã giảm giá cho khách hàng</p>
        </div>
        <button
          onClick={() => {
            setSelectedCoupon(null);
            setDialogOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-4 h-4" />
          Tạo mã mới
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex gap-4 flex-wrap">
          <div className="flex-1 min-w-[250px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Tìm theo mã hoặc mô tả..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="inactive">Đã tắt</option>
          </select>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Tag className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>Chưa có mã giảm giá nào</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Mã
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Mô tả
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Giảm giá
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Đơn tối thiểu
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Sử dụng
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Thời gian
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Trạng thái
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredCoupons.map((coupon) => {
                    const expired = isExpired(coupon);
                    const notStarted = isNotStarted(coupon);
                    
                    return (
                      <tr key={coupon.id || coupon._id} className="hover:bg-gray-50 transition">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Tag className="w-4 h-4 text-blue-600" />
                            <span className="font-mono font-bold text-blue-600">{coupon.code}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900 max-w-xs truncate">{coupon.description}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-orange-600">
                            {getDiscountDisplay(coupon)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {coupon.minOrderAmount > 0 ? `${coupon.minOrderAmount.toLocaleString('vi-VN')}đ` : 'Không'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {coupon.usageCount}/{coupon.usageLimit || '∞'}
                          </div>
                          {coupon.usageLimit && (
                            <div className="w-24 h-1.5 bg-gray-200 rounded-full mt-1">
                              <div
                                className="h-full bg-blue-500 rounded-full transition-all"
                                style={{ width: `${Math.min(100, (coupon.usageCount / coupon.usageLimit) * 100)}%` }}
                              />
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-xs text-gray-500">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(coupon.startDate).toLocaleDateString('vi-VN')}
                            </div>
                            <div className="flex items-center gap-1 mt-0.5">
                              <Calendar className="w-3 h-3" />
                              {new Date(coupon.endDate).toLocaleDateString('vi-VN')}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {expired ? (
                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
                              Hết hạn
                            </span>
                          ) : notStarted ? (
                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
                              Chưa bắt đầu
                            </span>
                          ) : coupon.isActive ? (
                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                              Hoạt động
                            </span>
                          ) : (
                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800">
                              Đã tắt
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEdit(coupon)}
                              className="text-blue-600 hover:text-blue-900 p-1 hover:bg-blue-50 rounded transition"
                              title="Chỉnh sửa"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            {coupon.isActive ? (
                              <button
                                onClick={() => handleToggle(coupon.id || coupon._id || '')}
                                className="text-orange-600 hover:text-orange-900 p-1 hover:bg-orange-50 rounded transition"
                                title="Tắt"
                              >
                                <PowerOff className="w-4 h-4" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleToggle(coupon.id || coupon._id || '')}
                                className="text-green-600 hover:text-green-900 p-1 hover:bg-green-50 rounded transition"
                                title="Bật"
                              >
                                <Power className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDelete(coupon.id || coupon._id || '')}
                              className="text-red-600 hover:text-red-900 p-1 hover:bg-red-50 rounded transition"
                              title="Xóa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  Trang {page} / {totalPages} · Tổng {data?.total} mã
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Trước
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Coupon Dialog */}
      <CouponDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setSelectedCoupon(null);
        }}
        coupon={selectedCoupon}
        onSuccess={() => {
          refetch();
          setDialogOpen(false);
          setSelectedCoupon(null);
        }}
      />
    </div>
  );
};

export default CouponsPage;
