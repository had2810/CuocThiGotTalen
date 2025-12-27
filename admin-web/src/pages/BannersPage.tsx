import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, Search } from 'lucide-react';
import { toast } from 'sonner';
import { bannerService } from '@/services/bannerService';
import BannerDialog from '@/components/banners/BannerDialog';

export default function BannersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<any | null>(null);

  // Fetch banners
  const { data, isLoading } = useQuery({
    queryKey: ['banners'],
    queryFn: () => bannerService.getAll(),
  });
  // API có thể trả về { items: [...] } hoặc array trực tiếp
  const banners = Array.isArray(data) ? data : data?.items || [];

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => bannerService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banners'] });
      toast.success('Đã xóa banner thành công');
    },
    onError: () => {
      toast.error('Xóa banner thất bại');
    },
  });

  const handleEdit = (banner: any) => {
    setEditingBanner(banner);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingBanner(null);
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Bạn có chắc muốn xóa banner này?')) {
      deleteMutation.mutate(id);
    }
  };

  const filteredBanners = banners.filter((banner: any) =>
    (banner.title || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Banner</h1>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Thêm banner
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Tìm kiếm banner..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
        />
      </div>

      {/* Banners Table */}
      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Đang tải...</div>
      ) : filteredBanners.length === 0 ? (
        <div className="text-center py-12 text-gray-500">Không có banner nào</div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hình ảnh</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tiêu đề</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mô tả</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Link</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thứ tự</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredBanners.map((banner: any) => (
                  <tr key={banner._id || banner.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <img
                        src={banner.image || 'https://via.placeholder.com/60'}
                        alt={banner.title}
                        className="w-12 h-12 rounded-lg object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://via.placeholder.com/60?text=No+Image';
                        }}
                      />
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-900">{banner.title}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{banner.description?.slice(0, 40)}</td>
                    <td className="px-6 py-4 text-sm text-blue-600 underline">{banner.link}</td>
                    <td className="px-6 py-4 text-sm">{banner.order}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${banner.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {banner.isActive ? 'Hiển thị' : 'Ẩn'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(banner)}
                          className="text-blue-600 hover:text-blue-800 transition"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(banner._id || banner.id!)}
                          className="text-red-600 hover:text-red-800 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dialog */}
      <BannerDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setEditingBanner(null);
        }}
        initialData={editingBanner}
        onSubmit={async (data) => {
          try {
            if (editingBanner) {
              await bannerService.update(editingBanner._id || editingBanner.id, data);
              toast.success('Cập nhật banner thành công');
            } else {
              await bannerService.create(data);
              toast.success('Thêm banner thành công');
            }
            setDialogOpen(false);
            setEditingBanner(null);
            queryClient.invalidateQueries({ queryKey: ['banners'] });
          } catch {
            toast.error('Lưu banner thất bại');
          }
        }}
      />
    </div>
  );
}
