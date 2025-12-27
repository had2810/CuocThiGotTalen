import { useState } from 'react';
import { Clock, Calendar } from 'lucide-react';
import Tabs, { TabItem } from '@/components/common/Tabs';
import BusinessHoursPage from './BusinessHoursPage';
import TimeSlotsPage from './TimeSlotsPage';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('business-hours');

  const tabs: TabItem[] = [
    {
      id: 'business-hours',
      label: 'Lịch hoạt động',
      icon: Calendar,
      content: <BusinessHoursPage />,
    },
    {
      id: 'time-slots',
      label: 'Khung giờ đặt trước',
      icon: Clock,
      content: <TimeSlotsPage />,
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Cài đặt Hệ thống</h1>
        <p className="text-gray-600 mt-1">Quản lý lịch hoạt động và khung giờ đặt trước của căn tin</p>
      </div>
      
      <Tabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
