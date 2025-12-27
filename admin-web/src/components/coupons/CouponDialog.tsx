import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { X, Calendar, Tag, Percent, DollarSign, Users, ShoppingCart } from 'lucide-react';
import { couponService } from '@/services/couponService';
import { toast } from 'sonner';
import type { Coupon } from '@/types/coupon';

const couponSchema = z.object({
  code: z.string()
    .min(3, 'Mã phải có ít nhất 3 ký tự')
    .max(20, 'Mã tối đa 20 ký tự')
    .regex(/^[A-Z0-9]+$/, 'Mã chỉ được chứa chữ hoa và số'),
  description: z.string().min(5, 'Mô tả phải có ít nhất 5 ký tự'),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.number().min(0.01, 'Giá trị giảm phải lớn hơn 0'),
  minOrderAmount: z.number().min(0, 'Giá trị đơn tối thiểu không hợp lệ').optional(),
  maxDiscountAmount: z.preprocess(
    (val) => {
      // Convert empty string or NaN to undefined
      if (val === '' || val === null || (typeof val === 'number' && isNaN(val))) {
        return undefined;
      }
      return val;
    },
    z.number().min(0, 'Giá trị giảm tối đa không hợp lệ').optional()
  ),
  startDate: z.string().min(1, 'Vui lòng chọn ngày bắt đầu'),
  endDate: z.string().min(1, 'Vui lòng chọn ngày kết thúc'),
  usageLimit: z.number().min(0, 'Giới hạn sử dụng không hợp lệ').optional(),
  usagePerUser: z.number().min(0, 'Giới hạn mỗi user không hợp lệ').optional(),
}).refine((data) => {
  if (data.discountType === 'percentage' && data.discountValue > 100) {
    return false;
  }
  return true;
}, {
  message: 'Giảm giá phần trăm không được vượt quá 100%',
  path: ['discountValue'],
}).refine((data) => {
  return new Date(data.endDate) > new Date(data.startDate);
}, {
  message: 'Ngày kết thúc phải sau ngày bắt đầu',
  path: ['endDate'],
});

type CouponFormData = z.infer<typeof couponSchema>;

interface CouponDialogProps {
  open: boolean;
  onClose: () => void;
  coupon?: Coupon | null;
  onSuccess: () => void;
}

const CouponDialog = ({ open, onClose, coupon, onSuccess }: CouponDialogProps) => {
  const isEdit = Boolean(coupon);
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<CouponFormData>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      discountType: 'percentage',
      minOrderAmount: 0,
      usageLimit: undefined,
      usagePerUser: undefined,
    },
  });

  const watchedDiscountType = watch('discountType');

  useEffect(() => {
    setDiscountType(watchedDiscountType);
  }, [watchedDiscountType]);

  useEffect(() => {
    if (open && coupon) {
      reset({
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        maxDiscountAmount: coupon.maxDiscountAmount || undefined,
        startDate: new Date(coupon.startDate).toISOString().slice(0, 16),
        endDate: new Date(coupon.endDate).toISOString().slice(0, 16),
        usageLimit: coupon.usageLimit || undefined,
        usagePerUser: coupon.usagePerUser || undefined,
      });
      setDiscountType(coupon.discountType);
    } else if (open) {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      reset({
        code: '',
        description: '',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 0,
        maxDiscountAmount: undefined,
        startDate: now.toISOString().slice(0, 16),
        endDate: tomorrow.toISOString().slice(0, 16),
        usageLimit: undefined,
        usagePerUser: undefined,
      });
      setDiscountType('percentage');
    }
  }, [open, coupon, reset]);

  const createMutation = useMutation({
    mutationFn: couponService.createCoupon,
    onSuccess: () => {
      toast.success('Tạo mã giảm giá thành công');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi khi tạo mã giảm giá');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      couponService.updateCoupon(id, data),
    onSuccess: () => {
      toast.success('Cập nhật mã giảm giá thành công');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi khi cập nhật mã giảm giá');
    },
  });

  const onSubmit = (data: CouponFormData) => {
    console.log('🔥 onSubmit called with data:', data);
    const payload = {
      ...data,
      code: data.code.toUpperCase(),
      minOrderAmount: data.minOrderAmount || 0,
      maxDiscountAmount: data.discountType === 'percentage' ? data.maxDiscountAmount : undefined,
      usageLimit: data.usageLimit || undefined,
      usagePerUser: data.usagePerUser || undefined,
    };
    
    // Remove maxDiscountAmount if NaN or undefined for fixed type
    if (data.discountType === 'fixed') {
      delete payload.maxDiscountAmount;
    }
    
    console.log('🔥 Payload to send:', payload);

    if (isEdit && coupon?.id) {
      updateMutation.mutate({ id: coupon.id, data: payload });
    } else {
      console.log('🔥 Creating new coupon...');
      createMutation.mutate(payload);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gradient-to-r from-blue-600 to-blue-700">
          <div className="flex items-center gap-3">
            <Tag className="w-6 h-6 text-white" />
            <h2 className="text-xl font-bold text-white">
              {isEdit ? 'Chỉnh sửa mã giảm giá' : 'Tạo mã giảm giá mới'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 p-2 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit, (errors) => {
          console.error('🔴 Validation errors:', errors);
        })} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mã giảm giá <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('code')}
                  type="text"
                  placeholder="VD: SUMMER2024"
                  disabled={isEdit}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none uppercase disabled:bg-gray-100"
                />
                {errors.code && (
                  <p className="text-red-500 text-xs mt-1">{errors.code.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Loại giảm giá <span className="text-red-500">*</span>
                </label>
                <select
                  {...register('discountType')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="percentage">Phần trăm (%)</option>
                  <option value="fixed">Số tiền cố định (đ)</option>
                </select>
                {errors.discountType && (
                  <p className="text-red-500 text-xs mt-1">{errors.discountType.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mô tả <span className="text-red-500">*</span>
              </label>
              <textarea
                {...register('description')}
                rows={3}
                placeholder="Mô tả về mã giảm giá..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
              />
              {errors.description && (
                <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>
              )}
            </div>

            {/* Discount Value */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {discountType === 'percentage' ? 'Giảm giá (%)' : 'Giảm giá (đ)'} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  {discountType === 'percentage' ? (
                    <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  ) : (
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  )}
                  <input
                    {...register('discountValue', { valueAsNumber: true })}
                    type="number"
                    step={discountType === 'percentage' ? '1' : '1000'}
                    placeholder={discountType === 'percentage' ? '10' : '50000'}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>
                {errors.discountValue && (
                  <p className="text-red-500 text-xs mt-1">{errors.discountValue.message}</p>
                )}
              </div>

              {discountType === 'percentage' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Giảm tối đa (đ)
                  </label>
                  <input
                    {...register('maxDiscountAmount', { 
                      valueAsNumber: true,
                      setValueAs: (v) => v === '' ? undefined : Number(v)
                    })}
                    type="number"
                    step="1000"
                    placeholder="100000"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                  {errors.maxDiscountAmount && (
                    <p className="text-red-500 text-xs mt-1">{errors.maxDiscountAmount.message}</p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Đơn hàng tối thiểu (đ)
              </label>
              <input
                {...register('minOrderAmount', { valueAsNumber: true })}
                type="number"
                step="1000"
                placeholder="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
              {errors.minOrderAmount && (
                <p className="text-red-500 text-xs mt-1">{errors.minOrderAmount.message}</p>
              )}
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ngày bắt đầu <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    {...register('startDate')}
                    type="datetime-local"
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>
                {errors.startDate && (
                  <p className="text-red-500 text-xs mt-1">{errors.startDate.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ngày kết thúc <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    {...register('endDate')}
                    type="datetime-local"
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>
                {errors.endDate && (
                  <p className="text-red-500 text-xs mt-1">{errors.endDate.message}</p>
                )}
              </div>
            </div>

            {/* Usage Limits */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="w-4 h-4" />
                    Giới hạn sử dụng (tổng)
                  </div>
                </label>
                <input
                  {...register('usageLimit', { valueAsNumber: true })}
                  type="number"
                  placeholder="Không giới hạn"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
                {errors.usageLimit && (
                  <p className="text-red-500 text-xs mt-1">{errors.usageLimit.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Giới hạn mỗi user
                  </div>
                </label>
                <input
                  {...register('usagePerUser', { valueAsNumber: true })}
                  type="number"
                  placeholder="Không giới hạn"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
                {errors.usagePerUser && (
                  <p className="text-red-500 text-xs mt-1">{errors.usagePerUser.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 mt-8 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {(createMutation.isPending || updateMutation.isPending) ? 'Đang xử lý...' : (isEdit ? 'Cập nhật' : 'Tạo mã')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CouponDialog;
