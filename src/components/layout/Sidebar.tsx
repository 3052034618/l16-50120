import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Award,
  FileText,
  MessageSquare,
  Users,
  Settings,
  LogOut,
  BookOpen,
  ClipboardCheck,
  BarChart3,
  UserCog,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import type { UserRole } from '../../../shared/types';

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
}

interface SidebarProps {
  role: UserRole;
  userName: string;
  avatar?: string;
}

const studentNavItems: NavItem[] = [
  { path: '/student', label: '评价总览', icon: <LayoutDashboard size={20} /> },
  { path: '/student/achievements', label: '成长事迹', icon: <Award size={20} /> },
  { path: '/student/report', label: '综合素质报告', icon: <FileText size={20} /> },
];

const teacherNavItems: NavItem[] = [
  { path: '/teacher', label: '工作台', icon: <LayoutDashboard size={20} /> },
  { path: '/teacher/students', label: '学生列表', icon: <Users size={20} /> },
  { path: '/teacher/evaluations', label: '评价录入', icon: <BookOpen size={20} /> },
  { path: '/teacher/review', label: '事迹审核', icon: <ClipboardCheck size={20} /> },
];

const parentNavItems: NavItem[] = [
  { path: '/parent', label: '家长中心', icon: <LayoutDashboard size={20} /> },
  { path: '/parent/messages', label: '消息沟通', icon: <MessageSquare size={20} /> },
];

const adminNavItems: NavItem[] = [
  { path: '/admin', label: '数据大盘', icon: <BarChart3 size={20} /> },
];

const roleNames: Record<UserRole, string> = {
  student: '学生端',
  teacher: '教师端',
  parent: '家长端',
  admin: '管理端',
};

export function Sidebar({ role, userName, avatar }: SidebarProps) {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  const navItems = (() => {
    switch (role) {
      case 'student':
        return studentNavItems;
      case 'teacher':
        return teacherNavItems;
      case 'parent':
        return parentNavItems;
      case 'admin':
        return adminNavItems;
      default:
        return [];
    }
  })();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-screen fixed left-0 top-0">
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center">
            <FileText className="text-white" size={20} />
          </div>
          <div>
            <h1 className="font-bold text-gray-800 text-lg">综合素质评价</h1>
            <p className="text-xs text-gray-500">{roleNames[role]}</p>
          </div>
        </div>
      </div>

      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          {avatar ? (
            <img src={avatar} alt={userName} className="w-10 h-10 rounded-full object-cover" />
          ) : (
            <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
              <Users className="text-primary-600" size={20} />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="font-medium text-gray-800 truncate">{userName}</p>
            <p className="text-xs text-gray-500">{roleNames[role]}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-primary-50 text-primary-600'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-4 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition-all duration-200"
        >
          <LogOut size={20} />
          <span>退出登录</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
