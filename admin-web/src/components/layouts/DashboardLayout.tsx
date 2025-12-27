import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Package, ShoppingCart, MessageSquare, LogOut, Menu, X, QrCode, Users, Ticket, Settings, CalendarDays, Bell } from 'lucide-react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { authService } from '@/services/authService';
import { chatService } from '@/services/chatService';
import { toast } from 'sonner';

type DashboardLayoutProps = {
  children?: React.ReactNode;
  title?: string;
};

export default function DashboardLayout({ children, title }: DashboardLayoutProps) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Fetch unread count realtime (refresh every 5 seconds)
  const { data: conversationsData } = useQuery({
    queryKey: ['unread-count'],
    queryFn: () => chatService.getAllConversations(1, 100),
    refetchInterval: 5000, // Refresh mỗi 5 giây
    retry: 1,
  });

  // Calculate total unread messages
  const totalUnread = conversationsData?.conversations.reduce((total, conv) => {
    const adminId = localStorage.getItem('userId');
    const unreadCount = conv.unreadCount && adminId ? conv.unreadCount[adminId] || 0 : 0;
    return total + unreadCount;
  }, 0) || 0;

  const handleLogout = () => {
    authService.logout();
    toast.success('Đã đăng xuất');
    navigate('/login');
  };

  const navItems = [
    { to: '/catalog', icon: Package, label: 'Catalog' },
    { to: '/menu-planner', icon: CalendarDays, label: 'Lên Menu' },
    { to: '/orders', icon: ShoppingCart, label: 'Đơn hàng' },
    { to: '/settings', icon: Settings, label: 'Cài đặt' },
    { to: '/users', icon: Users, label: 'Người dùng' },
    { to: '/coupons', icon: Ticket, label: 'Mã giảm giá' },
    { to: '/chats', icon: MessageSquare, label: 'Tin nhắn' },
    { to: '/broadcast', icon: Bell, label: 'Gửi thông báo' },
    { to: '/qr-scan', icon: QrCode, label: 'Quét QR' },
  ];

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="flex items-center justify-between h-16 px-6 border-b">
          <h1 className="text-xl font-bold text-gray-900">Admin Panel</h1>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="p-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition relative ${
                  isActive
                    ? 'bg-blue-50 text-blue-600 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              <span className="flex-1">{item.label}</span>
              {item.to === '/chats' && totalUnread > 0 && (
                <span className="bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5 animate-pulse">
                  {totalUnread > 99 ? '99+' : totalUnread}
                </span>
              )}
            </NavLink>
          ))}

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 transition mt-4"
          >
            <LogOut className="w-5 h-5" />
            <span>Đăng xuất</span>
          </button>
        </nav>
      </aside>

      {/* Main content */}
      <div className="lg:ml-64">
        {/* Top bar */}
        <header className="bg-white shadow-sm h-16 flex items-center px-4 lg:px-8">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden mr-4"
          >
            <Menu className="w-6 h-6" />
          </button>
          {title && (
            <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          )}
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-8">
          {children ? children : <Outlet />}
        </main>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
