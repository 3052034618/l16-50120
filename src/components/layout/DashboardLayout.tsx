import { Navigate, Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useAuthStore } from '../../store/useAuthStore';
import type { UserRole } from '../../../shared/types';

interface DashboardLayoutProps {
  allowedRole: UserRole;
}

export function DashboardLayout({ allowedRole }: DashboardLayoutProps) {
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== allowedRole) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar role={user.role} userName={user.name} avatar={user.avatar} />
      <main className="ml-64 p-6">
        <Outlet />
      </main>
    </div>
  );
}

export default DashboardLayout;
