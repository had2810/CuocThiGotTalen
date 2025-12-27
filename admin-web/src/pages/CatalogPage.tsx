import { useState } from 'react';
import { LayoutDashboard, Package, Image } from 'lucide-react';
import Tabs, { TabItem } from '@/components/common/Tabs';
import CategoriesPage from './CategoriesPage';
import ProductsPage from './ProductsPage';
import BannersPage from './BannersPage';

export default function CatalogPage() {
  const [activeTab, setActiveTab] = useState('categories');

  const tabs: TabItem[] = [
    {
      id: 'categories',
      label: 'Danh mục',
      icon: LayoutDashboard,
      content: <CategoriesPage />,
    },
    {
      id: 'products',
      label: 'Sản phẩm',
      icon: Package,
      content: <ProductsPage />,
    },
    {
      id: 'banners',
      label: 'Banner',
      icon: Image,
      content: <BannersPage />,
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Catalog</h1>
        <p className="text-gray-600 mt-1">Quản lý danh mục, sản phẩm và banner quảng cáo</p>
      </div>
      
      <Tabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
