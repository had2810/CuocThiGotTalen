import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Send, Trash2, Eye, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';

interface Broadcast {
  _id: string;
  title: string;
  message: string;
  showAsDialog: boolean;
  seenBy: Array<{ userId: string; seenAt: string }>;
  createdAt: string;
}

const BroadcastPage = () => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [showAsDialog, setShowAsDialog] = useState(true);
  const queryClient = useQueryClient();

  // Fetch broadcasts list
  const { data: broadcastsData, isLoading } = useQuery({
    queryKey: ['broadcasts'],
    queryFn: async () => {
      const response = await api.get('/notifications/broadcast/list');
      return response.data.data;
    },
  });

  const createBroadcastMutation = useMutation({
    mutationFn: async (data: { title: string; message: string; showAsDialog: boolean }) => {
      const response = await api.post('/notifications/broadcast', data);
      return response.data;
    },
    onSuccess: () => {
      toast.success('Thông báo đã được gửi tới tất cả người dùng!');
      setTitle('');
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['broadcasts'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi khi gửi thông báo');
    },
  });

  const deleteBroadcastMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/notifications/broadcast/${id}`);
    },
    onSuccess: () => {
      toast.success('Đã xóa thông báo');
      queryClient.invalidateQueries({ queryKey: ['broadcasts'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi khi xóa thông báo');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !message.trim()) {
      toast.error('Vui lòng điền đầy đủ tiêu đề và nội dung');
      return;
    }

    createBroadcastMutation.mutate({ title, message, showAsDialog });
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Bạn có chắc muốn xóa thông báo này?')) {
      deleteBroadcastMutation.mutate(id);
    }
  };

  const broadcasts = broadcastsData?.broadcasts || [];

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <Bell className="w-8 h-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">Gửi thông báo</h1>
          </div>
          <p className="text-gray-600">
            Gửi thông báo tới tất cả người dùng ứng dụng mobile
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form */}
          <div>
            <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-lg font-semibold mb-4">Tạo thông báo mới</h2>
              <div className="space-y-6">
                {/* Title */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tiêu đề <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ví dụ: Thông báo bảo trì hệ thống"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    maxLength={100}
                  />
                  <p className="text-xs text-gray-500 mt-1">{title.length}/100 ký tự</p>
                </div>

                {/* Message */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nội dung <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Nhập nội dung thông báo..."
                    rows={6}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                    maxLength={500}
                  />
                  <p className="text-xs text-gray-500 mt-1">{message.length}/500 ký tự</p>
                </div>

                {/* Show as Dialog */}
                <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg">
                  <input
                    type="checkbox"
                    id="showAsDialog"
                    checked={showAsDialog}
                    onChange={(e) => setShowAsDialog(e.target.checked)}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <label htmlFor="showAsDialog" className="text-sm text-gray-700 cursor-pointer">
                    Hiển thị dạng hộp thoại khi người dùng đăng nhập
                  </label>
                </div>

                {/* Preview */}
                {(title || message) && (
                  <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-xs font-medium text-gray-500 mb-2">Xem trước:</p>
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      <h3 className="font-semibold text-gray-900 mb-2">{title || 'Tiêu đề'}</h3>
                      <p className="text-gray-700 text-sm whitespace-pre-wrap">{message || 'Nội dung thông báo'}</p>
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={createBroadcastMutation.isPending}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-5 h-5" />
                  {createBroadcastMutation.isPending ? 'Đang gửi...' : 'Gửi thông báo'}
                </button>
              </div>
            </form>
          </div>

          {/* Broadcasts List */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-lg font-semibold mb-4">Thông báo đã gửi</h2>
            
            {isLoading ? (
              <div className="text-center py-8 text-gray-500">Đang tải...</div>
            ) : broadcasts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Chưa có thông báo nào được gửi
              </div>
            ) : (
              <div className="space-y-4 max-h-[600px] overflow-y-auto">
                {broadcasts.map((broadcast: Broadcast) => (
                  <div
                    key={broadcast._id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-gray-900 flex-1">{broadcast.title}</h3>
                      <button
                        onClick={() => handleDelete(broadcast._id)}
                        className="text-red-500 hover:text-red-700 p-1"
                        title="Xóa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{broadcast.message}</p>
                    
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(broadcast.createdAt).toLocaleString('vi-VN')}
                      </div>
                      <div className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {broadcast.seenBy.length} lượt xem
                      </div>
                      {broadcast.showAsDialog && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                          Dialog
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BroadcastPage;
