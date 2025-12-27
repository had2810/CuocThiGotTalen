import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { timeSlotService } from '@/services/timeSlotService';
import type { TimeSlot } from '@/types';

interface TimeSlotDialogProps {
  open: boolean;
  onClose: () => void;
  timeSlot: TimeSlot | null;
}

export default function TimeSlotDialog({ open, onClose, timeSlot }: TimeSlotDialogProps) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: '',
    mealType: 'lunch' as 'breakfast' | 'lunch',
    startTime: '',
    endTime: '',
    orderWindowStart: '18:00',
    orderWindowEnd: '08:00',
    isActive: true,
  });

  // Reset form khi mở dialog hoặc đổi timeSlot
  useEffect(() => {
    if (open) {
      if (timeSlot) {
        setFormData({
          name: timeSlot.name || '',
          mealType: timeSlot.mealType || 'lunch',
          startTime: timeSlot.startTime || '',
          endTime: timeSlot.endTime || '',
          orderWindowStart: timeSlot.orderWindowStart || '18:00',
          orderWindowEnd: timeSlot.orderWindowEnd || '08:00',
          isActive: timeSlot.isActive ?? true,
        });
      } else {
        setFormData({
          name: '',
          mealType: 'lunch',
          startTime: '',
          endTime: '',
          orderWindowStart: '18:00',
          orderWindowEnd: '08:00',
          isActive: true,
        });
      }
    }
  }, [timeSlot, open]);

  const mutation = useMutation({
    mutationFn: (data: typeof formData) =>
      timeSlot
        ? timeSlotService.update(timeSlot.id || timeSlot._id!, data)
        : timeSlotService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['time-slots'] });
      toast.success(timeSlot ? 'Cập nhật khung giờ thành công!' : 'Tạo khung giờ mới thành công!');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || error.message || 'Có lỗi xảy ra');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('Vui lòng nhập tên khung giờ');
      return;
    }
    if (!formData.startTime || !formData.endTime) {
      toast.error('Vui lòng chọn giờ bắt đầu và kết thúc');
      return;
    }

    mutation.mutate(formData);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[95vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">
            {timeSlot ? 'Chỉnh sửa khung giờ' : 'Tạo khung giờ mới'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-xl transition-all duration-200"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Tên khung giờ */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Tên khung giờ <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="VD: Sáng sớm, Giờ trưa, Chiều muộn..."
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              required
            />
          </div>

          {/* Loại bữa ăn - MEAL TYPE */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Loại bữa ăn <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.mealType}
              onChange={(e) => setFormData({ ...formData, mealType: e.target.value as 'breakfast' | 'lunch' })}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition font-medium"
              required
            >
              <option value="breakfast">🌅 Bữa sáng (Breakfast)</option>
              <option value="lunch">🍽️ Bữa trưa (Lunch)</option>
            </select>
            <p className="text-xs text-gray-500 mt-2 bg-blue-50 py-2 px-3 rounded-lg">
              💡 Khung giờ này sẽ chỉ hiển thị khi khách chọn menu tương ứng
            </p>
          </div>

          {/* Giờ bắt đầu & kết thúc - ĐẸP 24h */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Giờ bắt đầu (nhận đồ) <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition text-lg font-medium"
                required
              />
              <p className="text-xs text-gray-500 mt-2 text-center bg-gray-50 py-1 rounded-lg">
                VD: 07:00, 11:30
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Giờ kết thúc (nhận đồ) <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition text-lg font-medium"
                required
              />
              <p className="text-xs text-gray-500 mt-2 text-center bg-gray-50 py-1 rounded-lg">
                VD: 09:00, 13:30
              </p>
            </div>
          </div>

          {/* Khung giờ CHO PHÉP ĐẶT HÀNG */}
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
            <h3 className="text-sm font-bold text-orange-800 mb-3">
              ⏰ Khung giờ cho phép đặt hàng
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">
                  Bắt đầu đặt từ
                </label>
                <input
                  type="time"
                  value={formData.orderWindowStart}
                  onChange={(e) => setFormData({ ...formData, orderWindowStart: e.target.value })}
                  className="w-full px-3 py-2 border border-orange-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition text-base font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">
                  Kết thúc đặt lúc
                </label>
                <input
                  type="time"
                  value={formData.orderWindowEnd}
                  onChange={(e) => setFormData({ ...formData, orderWindowEnd: e.target.value })}
                  className="w-full px-3 py-2 border border-orange-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition text-base font-medium"
                />
              </div>
            </div>
            <p className="text-xs text-orange-700 mt-3 leading-relaxed">
              💡 <strong>VD:</strong> Sáng (18:00 → 23:59), Trưa (18:00 → 08:00)
            </p>
          </div>

          {/* Trạng thái */}
          <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
            />
            <label htmlFor="isActive" className="text-gray-700 font-medium cursor-pointer select-none">
              Kích hoạt khung giờ này
            </label>
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl font-medium transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {mutation.isPending ? 'Đang lưu...' : timeSlot ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}