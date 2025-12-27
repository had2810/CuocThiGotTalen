import { useState } from 'react';
import { ShoppingCart, Calendar, ChefHat } from 'lucide-react';
import Tabs, { TabItem } from '@/components/common/Tabs';
import OrdersPage from './OrdersPage';
import PreOrdersPage from './PreOrdersPage';
import KitchenPage from './KitchenPage';

export default function OrderManagementPage() {
  const [activeTab, setActiveTab] = useState('orders');

  const tabs: TabItem[] = [
    {
      id: 'orders',
      label: 'Đơn hàng thường',
      icon: ShoppingCart,
      content: <OrdersPage />,
    },
    {
      id: 'preorders',
      label: 'Đơn đặt trước',
      icon: Calendar,
      content: <PreOrdersPage />,
    },
    {
      id: 'kitchen',
      label: 'Kitchen Display',
      icon: ChefHat,
      content: <KitchenPage />,
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Đơn hàng</h1>
        <p className="text-gray-600 mt-1">Theo dõi đơn hàng thường, đơn đặt trước và màn hình bếp</p>
      </div>
      
      <Tabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
