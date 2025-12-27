import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Plus, Trash2, Save, Send, ChefHat, Package, CheckCircle2, XCircle } from 'lucide-react';
import { menuService, type CreateMenuData } from '@/services/menuService';
import { productService } from '@/services/productService';
import { toast } from 'sonner';

export default function MenuPlannerPage() {
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [selectedMealType, setSelectedMealType] = useState<'breakfast' | 'lunch'>('breakfast');
  const [isCreating, setIsCreating] = useState(false);
  const [editingItems, setEditingItems] = useState<any[]>([]);

  // Fetch products for selection
  const { data: productsData } = useQuery({
    queryKey: ['products'],
    queryFn: () => productService.getAll(),
  });

  const products = (Array.isArray(productsData) ? productsData : (productsData as any)?.items || []) as any[];

  // Fetch menu for selected date and meal
  const { data: currentMenu, isLoading } = useQuery({
    queryKey: ['menu', selectedDate, selectedMealType],
    queryFn: () => menuService.getByDateAndMeal(selectedDate, selectedMealType),
  });

  // Fetch week menus for calendar view
  const weekStart = useMemo(() => {
    const date = new Date(selectedDate);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1); // Monday
    return new Date(date.setDate(diff)).toISOString().split('T')[0];
  }, [selectedDate]);

  const weekEnd = useMemo(() => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + 6);
    return date.toISOString().split('T')[0];
  }, [weekStart]);

  const { data: weekMenus } = useQuery({
    queryKey: ['menus-week', weekStart, weekEnd],
    queryFn: () => menuService.getByDateRange(weekStart, weekEnd),
  });

  // Create menu mutation
  const createMenuMutation = useMutation({
    mutationFn: (data: CreateMenuData) => menuService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu'] });
      queryClient.invalidateQueries({ queryKey: ['menus-week'] });
      toast.success('Tạo menu thành công!');
      setIsCreating(false);
      setEditingItems([]);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi tạo menu');
    },
  });

  // Update menu mutation
  const updateMenuMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => menuService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu'] });
      queryClient.invalidateQueries({ queryKey: ['menus-week'] });
      toast.success('Cập nhật menu thành công!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi cập nhật menu');
    },
  });

  // Publish menu mutation
  const publishMenuMutation = useMutation({
    mutationFn: (id: string) => menuService.publish(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu'] });
      queryClient.invalidateQueries({ queryKey: ['menus-week'] });
      toast.success('Đã publish menu!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi publish menu');
    },
  });

  // Delete menu mutation
  const deleteMenuMutation = useMutation({
    mutationFn: (id: string) => menuService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu'] });
      queryClient.invalidateQueries({ queryKey: ['menus-week'] });
      toast.success('Đã xóa menu!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi xóa menu');
    },
  });

  const handleCreateMenu = () => {
    if (editingItems.length === 0) {
      toast.error('Vui lòng thêm ít nhất 1 món vào menu');
      return;
    }

    createMenuMutation.mutate({
      date: selectedDate,
      mealType: selectedMealType,
      items: editingItems.map((item) => ({
        productId: item.productId,
        maxQuantity: item.maxQuantity || null,
        specialPrice: item.specialPrice || null,
        isAvailable: item.isAvailable !== false,
      })),
    });
  };

  const handleUpdateMenu = () => {
    if (!currentMenu) return;

    updateMenuMutation.mutate({
      id: currentMenu._id,
      data: {
        items: editingItems.map((item) => ({
          productId: typeof item.productId === 'object' ? item.productId._id : item.productId,
          maxQuantity: item.maxQuantity || null,
          specialPrice: item.specialPrice || null,
          isAvailable: item.isAvailable !== false,
          orderedQuantity: item.orderedQuantity || 0,
        })),
      },
    });
  };

  const handleAddProduct = (productId: string) => {
    const product = products.find((p) => p._id === productId);
    if (!product) return;

    const existing = editingItems.find(
      (item) => (typeof item.productId === 'object' ? item.productId._id : item.productId) === productId
    );
    if (existing) {
      toast.warning('Món này đã có trong menu');
      return;
    }

    setEditingItems([
      ...editingItems,
      {
        productId: product,
        maxQuantity: null,
        specialPrice: null,
        isAvailable: true,
        orderedQuantity: 0,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setEditingItems(editingItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const newItems = [...editingItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setEditingItems(newItems);
  };

  const startEditing = () => {
    if (currentMenu) {
      setEditingItems(currentMenu.items.map((item) => ({ ...item })));
    } else {
      setIsCreating(true);
      setEditingItems([]);
    }
  };

  const cancelEditing = () => {
    setIsCreating(false);
    setEditingItems([]);
  };

  const getMenuStatus = (date: string, mealType: 'breakfast' | 'lunch') => {
    if (!weekMenus) return null;
    return weekMenus.find((m) => m.date.split('T')[0] === date && m.mealType === mealType);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center py-12">Đang tải...</div>;
  }

  const isEditing = isCreating || editingItems.length > 0;

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <ChefHat className="w-7 h-7 text-orange-600" />
              Lên Menu Hàng Ngày
            </h1>
            <p className="text-sm text-gray-600 mt-1">Quản lý thực đơn cho từng bữa ăn</p>
          </div>
        </div>

        {/* Date & Meal Type Selector */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Chọn ngày</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Bữa ăn</label>
            <select
              value={selectedMealType}
              onChange={(e) => setSelectedMealType(e.target.value as 'breakfast' | 'lunch')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            >
              <option value="breakfast">🌅 Bữa sáng</option>
              <option value="lunch">🍱 Bữa trưa</option>
            </select>
          </div>
        </div>
      </div>

      {/* Week Calendar Overview */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-600" />
          Lịch tuần
        </h2>
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, i) => {
            const date = new Date(weekStart);
            date.setDate(date.getDate() + i);
            const dateStr = date.toISOString().split('T')[0];
            const breakfastMenu = getMenuStatus(dateStr, 'breakfast');
            const lunchMenu = getMenuStatus(dateStr, 'lunch');

            return (
              <div
                key={i}
                className={`p-3 border rounded-lg text-center cursor-pointer transition ${
                  dateStr === selectedDate
                    ? 'border-orange-500 bg-orange-50'
                    : 'border-gray-200 hover:border-orange-300'
                }`}
                onClick={() => setSelectedDate(dateStr)}
              >
                <div className="text-xs text-gray-500">
                  {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][date.getDay()]}
                </div>
                <div className="text-sm font-bold">{date.getDate()}</div>
                <div className="mt-1 space-y-1">
                  <div className={`text-xs ${breakfastMenu?.status === 'published' ? 'text-green-600' : 'text-gray-400'}`}>
                    {breakfastMenu?.status === 'published' ? '✓ Sáng' : '○ Sáng'}
                  </div>
                  <div className={`text-xs ${lunchMenu?.status === 'published' ? 'text-green-600' : 'text-gray-400'}`}>
                    {lunchMenu?.status === 'published' ? '✓ Trưa' : '○ Trưa'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Menu Content */}
      {!currentMenu && !isEditing ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Chưa có menu cho ngày này</h3>
          <p className="text-gray-600 mb-6">Tạo menu mới hoặc copy từ ngày khác</p>
          <button
            onClick={startEditing}
            className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition flex items-center gap-2 mx-auto"
          >
            <Plus className="w-5 h-5" />
            Tạo menu mới
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          {/* Menu Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Menu {selectedMealType === 'breakfast' ? 'Bữa sáng' : 'Bữa trưa'}
              </h2>
              {currentMenu && (
                <div className="flex items-center gap-2 mt-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      currentMenu.status === 'published'
                        ? 'bg-green-100 text-green-800'
                        : currentMenu.status === 'draft'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {currentMenu.status === 'published' ? '✓ Published' : currentMenu.status === 'draft' ? '○ Draft' : '◉ Archived'}
                  </span>
                  {currentMenu.createdBy && (
                    <span className="text-xs text-gray-500">bởi {currentMenu.createdBy.fullName}</span>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!isEditing && currentMenu && (
                <>
                  <button
                    onClick={startEditing}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Chỉnh sửa
                  </button>
                  {currentMenu.status === 'draft' && (
                    <button
                      onClick={() => publishMenuMutation.mutate(currentMenu._id)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Publish
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (confirm('Bạn chắc chắn muốn xóa menu này?')) {
                        deleteMenuMutation.mutate(currentMenu._id);
                      }
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Xóa
                  </button>
                </>
              )}
              {isEditing && (
                <>
                  <button
                    onClick={cancelEditing}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    Hủy
                  </button>
                  <button
                    onClick={currentMenu ? handleUpdateMenu : handleCreateMenu}
                    disabled={editingItems.length === 0}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Save className="w-4 h-4" />
                    {currentMenu ? 'Cập nhật' : 'Tạo menu'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Add Product Section (when editing) */}
          {isEditing && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <label className="block text-sm font-medium text-gray-700 mb-2">Thêm món vào menu</label>
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    handleAddProduct(e.target.value);
                    e.target.value = '';
                  }
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              >
                <option value="">-- Chọn món --</option>
                {products.map((product) => (
                  <option key={product._id} value={product._id}>
                    {product.name} - {formatCurrency(product.price)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Menu Items Table */}
          {(isEditing ? editingItems : currentMenu?.items || []).length === 0 ? (
            <div className="text-center py-12 text-gray-500">Chưa có món nào trong menu</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Món ăn</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Giá gốc</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Giá đặc biệt</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                    {isEditing && (
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Thao tác</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {(isEditing ? editingItems : currentMenu?.items || []).map((item, index) => {
                    const product = typeof item.productId === 'object' ? item.productId : null;
                    if (!product) return null;

                    return (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            {product.image && (
                              <img src={product.image} alt={product.name} className="w-12 h-12 object-cover rounded" />
                            )}
                            <div className="font-medium text-gray-900">{product.name}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right text-gray-600">
                          {formatCurrency(product.price)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {isEditing ? (
                            <input
                              type="number"
                              value={item.specialPrice || ''}
                              onChange={(e) => handleItemChange(index, 'specialPrice', e.target.value ? Number(e.target.value) : null)}
                              placeholder="Không có"
                              className="w-32 px-3 py-1 border border-gray-300 rounded text-right"
                            />
                          ) : (
                            <span className={item.specialPrice ? 'text-orange-600 font-medium' : 'text-gray-400'}>
                              {item.specialPrice ? formatCurrency(item.specialPrice) : '-'}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {isEditing ? (
                            <button
                              onClick={() => handleItemChange(index, 'isAvailable', !item.isAvailable)}
                              className={`p-2 rounded transition ${
                                item.isAvailable
                                  ? 'text-green-600 hover:bg-green-50'
                                  : 'text-gray-400 hover:bg-gray-50'
                              }`}
                            >
                              {item.isAvailable ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                            </button>
                          ) : (
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                                item.isAvailable ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {item.isAvailable ? 'Available' : 'Unavailable'}
                            </span>
                          )}
                        </td>
                        {isEditing && (
                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={() => handleRemoveItem(index)}
                              className="text-red-600 hover:text-red-800 transition"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
