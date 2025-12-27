import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, Plus, Edit, Trash2, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { timeSlotService } from '@/services/timeSlotService';
import type { TimeSlot } from '@/types';
import TimeSlotDialog from '@/components/time-slots/TimeSlotDialog';

export default function TimeSlotsPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  // Fetch all time slots (Admin view)
  const { data: allSlots, isLoading } = useQuery({
    queryKey: ['time-slots'],
    queryFn: () => timeSlotService.getAll(),
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => timeSlotService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['time-slots'] });
      toast.success('Xóa khung giờ thành công');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Xóa khung giờ thất bại');
    },
  });

  const handleCreate = () => {
    setSelectedSlot(null);
    setDialogOpen(true);
  };

  const handleEdit = (slot: TimeSlot) => {
    setSelectedSlot(slot);
    setDialogOpen(true);
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Bạn có chắc muốn xóa khung giờ "${name}"?`)) {
      deleteMutation.mutate(id);
    }
  };

  const slots = allSlots || [];

  // Helper functions
  const getMealTypeLabel = (mealType: string) => {
    return mealType === 'breakfast' ? 'Bữa sáng' : 'Bữa trưa';
  };

  const getMealTypeIcon = (mealType: string) => {
    return mealType === 'breakfast' ? '🌅' : '🍽️';
  };

  const getMealTypeColor = (mealType: string) => {
    return mealType === 'breakfast' 
      ? { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-200' }
      : { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' };
  };

  // Group by active status and mealType
  const activeSlots = slots.filter(s => s.isActive);
  const inactiveSlots = slots.filter(s => !s.isActive);
  
  const breakfastSlots = activeSlots.filter(s => s.mealType === 'breakfast');
  const lunchSlots = activeSlots.filter(s => s.mealType === 'lunch');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý Khung giờ Đặt trước</h1>
          <p className="text-gray-600 mt-1">
            Cấu hình time slots cho tính năng Pre-order
          </p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Tạo Khung giờ
        </button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Clock className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <div className="text-sm text-gray-600">Tổng khung giờ</div>
              <div className="text-2xl font-bold text-gray-900">{slots.length}</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <div className="text-sm text-gray-600">Đang hoạt động</div>
              <div className="text-2xl font-bold text-gray-900">{activeSlots.length}</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-orange-200 p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-orange-100 rounded-lg">
              <span className="text-2xl">🌅</span>
            </div>
            <div>
              <div className="text-sm text-gray-600">Bữa sáng</div>
              <div className="text-2xl font-bold text-orange-900">{breakfastSlots.length}</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-green-200 p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 rounded-lg">
              <span className="text-2xl">🍽️</span>
            </div>
            <div>
              <div className="text-sm text-gray-600">Bữa trưa</div>
              <div className="text-2xl font-bold text-green-900">{lunchSlots.length}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Time Slots */}
      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Đang tải...</div>
      ) : (
        <>
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Khung giờ Đang hoạt động ({activeSlots.length})
            </h2>
            
            {activeSlots.length === 0 ? (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center text-gray-500">
                Chưa có khung giờ nào đang hoạt động
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeSlots.map((slot) => {
                  const mealColor = getMealTypeColor(slot.mealType);
                  return (
                  <div
                    key={slot.id || slot._id}
                    className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xl">{getMealTypeIcon(slot.mealType)}</span>
                          <h3 className="font-semibold text-gray-900">{slot.name}</h3>
                        </div>
                        <div className="text-sm text-blue-600 font-medium mt-1">
                          {slot.startTime} - {slot.endTime}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 items-end">
                        <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                          Active
                        </span>
                        <span className={`px-2 py-1 ${mealColor.bg} ${mealColor.text} text-xs font-medium rounded-full`}>
                          {getMealTypeLabel(slot.mealType)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <div className="text-xs text-blue-700 font-semibold mb-1">🕐 Giờ nhận đồ</div>
                        <div className="text-blue-900 font-bold">{slot.startTime} - {slot.endTime}</div>
                      </div>
                      
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                        <div className="text-xs text-orange-700 font-semibold mb-1">⏰ Khung giờ đặt hàng</div>
                        <div className="text-orange-900 font-bold">
                          {slot.orderWindowStart || '00:00'} - {slot.orderWindowEnd || '23:59'}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-gray-600">Trạng thái:</span>
                        <span className={`font-medium ${slot.isActive ? 'text-green-600' : 'text-red-600'}`}>
                          {slot.isActive ? 'Hoạt động' : 'Tạm ngưng'}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200">
                      <button
                        onClick={() => handleEdit(slot)}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      >
                        <Edit className="w-4 h-4" />
                        Sửa
                      </button>
                      <button
                        onClick={() => handleDelete(slot.id || slot._id!, slot.name)}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                        Xóa
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Inactive Time Slots */}
          {inactiveSlots.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Khung giờ Tạm dừng ({inactiveSlots.length})
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {inactiveSlots.map((slot) => {
                  const mealColor = getMealTypeColor(slot.mealType);
                  return (
                  <div
                    key={slot.id || slot._id}
                    className="bg-gray-50 rounded-lg shadow-sm border border-gray-200 p-6 opacity-60"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xl">{getMealTypeIcon(slot.mealType)}</span>
                          <h3 className="font-semibold text-gray-900">{slot.name}</h3>
                        </div>
                        <div className="text-sm text-gray-600 font-medium mt-1">
                          {slot.startTime} - {slot.endTime}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 items-end">
                        <span className="px-2 py-1 bg-gray-200 text-gray-600 text-xs font-medium rounded-full">
                          Inactive
                        </span>
                        <span className={`px-2 py-1 ${mealColor.bg} ${mealColor.text} text-xs font-medium rounded-full opacity-70`}>
                          {getMealTypeLabel(slot.mealType)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="bg-gray-100 border border-gray-300 rounded-lg p-3">
                        <div className="text-xs text-gray-600 font-semibold mb-1">🕐 Giờ nhận đồ</div>
                        <div className="text-gray-800 font-bold">{slot.startTime} - {slot.endTime}</div>
                      </div>
                      
                      <div className="bg-gray-100 border border-gray-300 rounded-lg p-3">
                        <div className="text-xs text-gray-600 font-semibold mb-1">⏰ Khung giờ đặt hàng</div>
                        <div className="text-gray-800 font-bold">
                          {slot.orderWindowStart || '00:00'} - {slot.orderWindowEnd || '23:59'}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200">
                      <button
                        onClick={() => handleEdit(slot)}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      >
                        <Edit className="w-4 h-4" />
                        Sửa
                      </button>
                      <button
                        onClick={() => handleDelete(slot.id || slot._id!, slot.name)}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                        Xóa
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Dialog */}
      <TimeSlotDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setSelectedSlot(null);
        }}
        timeSlot={selectedSlot}
      />
    </div>
  );
}
