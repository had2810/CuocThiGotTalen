import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import LoginPage from './pages/LoginPage';
import DashboardLayout from './components/layouts/DashboardLayout';
import CatalogPage from './pages/CatalogPage';
import OrderManagementPage from './pages/OrderManagementPage';
import SettingsPage from './pages/SettingsPage';
import ChatsPage from './pages/ChatsPage';
import MenuPlannerPage from './pages/MenuPlannerPage';
import { authService } from './services/authService';
import QRScanPage from './pages/QRScanPage';
import UsersPage from './pages/UsersPage';
import UserDetailPage from './pages/UserDetailPage';
import CouponsPage from './pages/CouponsPage';
import BroadcastPage from './pages/BroadcastPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <>
      <Toaster position="top-right" richColors />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/catalog" replace />} />
          <Route path="catalog" element={<CatalogPage />} />
          <Route path="menu-planner" element={<MenuPlannerPage />} />
          <Route path="orders" element={<OrderManagementPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="chats" element={<ChatsPage />} />
          <Route path="qr-scan" element={<QRScanPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="users/:userId" element={<UserDetailPage />} />
          <Route path="coupons" element={<CouponsPage />} />
          <Route path="broadcast" element={<BroadcastPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
