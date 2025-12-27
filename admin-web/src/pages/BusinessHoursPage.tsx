import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Calendar, AlertCircle, Plus } from 'lucide-react';
import { businessHoursService } from '@/services/businessHoursService';
import { toast } from 'sonner';

const BusinessHoursPage = () => {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [createForm, setCreateForm] = useState({
    weekStartDate: '',
    weekEndDate: '',
    activeDays: [1, 2, 3, 4, 5, 6] as number[], // Default: T2-T7 làm việc
    note: '',
  });

  const { data: hoursData, isLoading, refetch } = useQuery({
    queryKey: ['business-hours'],
    queryFn: businessHoursService.getAll,
    staleTime: 30000,
  });

  const createWeekMutation = useMutation({
    mutationFn: businessHoursService.createWeekSchedule,
    onSuccess: () => {
      toast.success('Đã tạo lịch làm việc cho cả tuần');
      refetch();
      setShowCreateDialog(false);
      setCreateForm({
        weekStartDate: '',
        weekEndDate: '',
        activeDays: [1, 2, 3, 4, 5, 6],
        note: '',
      });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi khi tạo lịch');
    },
  });

  const handleCreateWeekSchedule = () => {
    createWeekMutation.mutate({
      weekStartDate: createForm.weekStartDate,
      weekEndDate: createForm.weekEndDate,
      activeDays: createForm.activeDays,
      note: createForm.note,
    });
  };

  const toggleActiveDay = (dayOfWeek: number) => {
    setCreateForm(prev => ({
      ...prev,
      activeDays: prev.activeDays.includes(dayOfWeek)
        ? prev.activeDays.filter(d => d !== dayOfWeek)
        : [...prev.activeDays, dayOfWeek],
    }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Đang tải...</div>
      </div>
    );
  }

  const schedules = hoursData || [];

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Calendar className="w-7 h-7" />
              Lịch làm việc
            </h1>
            <p className="text-gray-600 mt-1">Quản lý lịch làm việc theo tuần của căn tin</p>
          </div>
          
          <button
            onClick={() => setShowCreateDialog(true)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            <Plus className="w-4 h-4" />
            Tạo lịch tuần
          </button>
        </div>

        {/* Info Alert */}
        <div className="flex items-start gap-2 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
          <div className="text-sm text-blue-900">
            <p className="font-medium">Lưu ý:</p>
            <ul className="mt-1 list-disc list-inside space-y-1">
              <li>Mỗi lịch áp dụng cho 1 tuần từ Thứ 2 đến Chủ nhật</li>
              <li>Chọn ngày nào căn tin làm việc (màu xanh) hoặc nghỉ (màu đỏ)</li>
              <li>Giờ mở cửa/đóng cửa được quản lý ở phần TimeSlot</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Schedules List */}
      <div className="space-y-4">
        {schedules.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">Chưa có lịch làm việc nào</p>
            <p className="text-sm text-gray-400 mt-1">Nhấn "Tạo lịch tuần" để bắt đầu</p>
          </div>
        ) : (
          schedules.map((schedule: any) => (
            <div key={schedule.id} className="bg-white rounded-lg shadow p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Tuần: {new Date(schedule.weekStartDate).toLocaleDateString('vi-VN')} 
                    {' → '}
                    {new Date(schedule.weekEndDate).toLocaleDateString('vi-VN')}
                  </h3>
                  {schedule.note && (
                    <p className="text-sm text-gray-600 mt-1">{schedule.note}</p>
                  )}
                </div>
                {schedule.isCurrentWeek && (
                  <span className="px-3 py-1 bg-green-100 text-green-700 text-sm font-medium rounded-full">
                    Tuần hiện tại
                  </span>
                )}
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-2">
                {schedule.schedule?.map((day: any) => (
                  <div
                    key={day.dayOfWeek}
                    className={`p-3 rounded-lg text-center ${
                      day.isActive
                        ? 'bg-green-50 border border-green-200'
                        : 'bg-red-50 border border-red-200'
                    }`}
                  >
                    <div className={`text-xs font-medium ${
                      day.isActive ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {day.dayName}
                    </div>
                    <div className={`text-sm mt-1 ${
                      day.isActive ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {day.isActive ? 'Làm việc' : 'Nghỉ'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Week Schedule Dialog */}
      {showCreateDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Tạo lịch làm việc cả tuần</h2>
              
              <div className="space-y-4">
                {/* Ngày bắt đầu tuần */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ngày bắt đầu tuần (Thứ 2)
                  </label>
                  <input
                    type="date"
                    value={createForm.weekStartDate}
                    onChange={(e) => setCreateForm({ ...createForm, weekStartDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Ngày kết thúc tuần */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ngày kết thúc tuần (Chủ nhật)
                  </label>
                  <input
                    type="date"
                    value={createForm.weekEndDate}
                    onChange={(e) => setCreateForm({ ...createForm, weekEndDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Ngày làm việc */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Chọn ngày làm việc
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { day: 1, name: 'T2' },
                      { day: 2, name: 'T3' },
                      { day: 3, name: 'T4' },
                      { day: 4, name: 'T5' },
                      { day: 5, name: 'T6' },
                      { day: 6, name: 'T7' },
                      { day: 7, name: 'CN' },
                    ].map(({ day, name }) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleActiveDay(day)}
                        className={`px-3 py-2 text-sm rounded border transition-colors ${
                          createForm.activeDays.includes(day)
                            ? 'bg-green-100 border-green-300 text-green-700 font-medium'
                            : 'bg-red-100 border-red-300 text-red-700'
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Xanh = Làm việc, Đỏ = Nghỉ
                  </p>
                </div>

                {/* Ghi chú */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ghi chú (tùy chọn)
                  </label>
                  <textarea
                    value={createForm.note}
                    onChange={(e) => setCreateForm({ ...createForm, note: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="VD: Tuần lễ 30/4..."
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 mt-6">
                <button
                  onClick={() => setShowCreateDialog(false)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button
                  onClick={handleCreateWeekSchedule}
                  disabled={createWeekMutation.isPending}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  {createWeekMutation.isPending ? 'Đang tạo...' : 'Tạo lịch'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BusinessHoursPage;
