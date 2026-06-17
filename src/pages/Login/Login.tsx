import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  BookOpen,
  GraduationCap,
  Shield,
  Eye,
  EyeOff,
  ArrowRight,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { authApi } from '../../services/api';
import type { UserRole } from '../../../shared/types';

const roles: { key: UserRole; label: string; icon: React.ReactNode; description: string; color: string }[] = [
  {
    key: 'student',
    label: '学生',
    icon: <GraduationCap size={24} />,
    description: '查看个人评价，上传成长事迹',
    color: 'from-blue-500 to-blue-600',
  },
  {
    key: 'teacher',
    label: '教师',
    icon: <BookOpen size={24} />,
    description: '评价管理，事迹审核，家校沟通',
    color: 'from-green-500 to-green-600',
  },
  {
    key: 'parent',
    label: '家长',
    icon: <User size={24} />,
    description: '查看孩子评价，与老师沟通',
    color: 'from-amber-500 to-amber-600',
  },
  {
    key: 'admin',
    label: '管理员',
    icon: <Shield size={24} />,
    description: '数据统计，评优推优，用户管理',
    color: 'from-purple-500 to-purple-600',
  },
];

export function Login() {
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { login, isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(`/${user.role}`, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    setError('');

    const demoAccounts: Record<UserRole, string> = {
      student: 'zhangmingxuan',
      teacher: 'wangjianguo',
      parent: 'zhangwei',
      admin: 'admin',
    };
    setUsername(demoAccounts[role]);
    setPassword('123456');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authApi.login({
        username,
        password,
        role: selectedRole,
      });

      login(response.user, response.token);
      navigate(`/${selectedRole}`, { replace: true });
    } catch (err: any) {
      setError(err.message || '登录失败，请检查账号密码');
    } finally {
      setLoading(false);
    }
  };

  const selectedRoleInfo = roles.find((r) => r.key === selectedRole);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-primary-100 flex items-center justify-center p-6">
      <div className="w-full max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="hidden lg:block">
            <div className="mb-8">
              <h1 className="text-4xl font-bold text-gray-800 mb-4">
                中小学学生
                <br />
                <span className="text-primary-600">综合素质评价平台</span>
              </h1>
              <p className="text-gray-600 text-lg">
                超越传统成绩评价，关注学生全面发展
              </p>
            </div>

            <div className="space-y-4">
              {[
                '德育、智育、体育、美育、劳育、创新六维评价',
                '学生成长事迹档案，记录每一次进步',
                '家校互动沟通，共育孩子未来',
                '数据驱动决策，助力教育管理',
              ].map((item, index) => (
                <div key={index} className="flex items-center gap-3 text-gray-700">
                  <div className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <ArrowRight size={14} className="text-primary-600" />
                  </div>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">欢迎登录</h2>
            <p className="text-gray-500 mb-6">请选择您的身份后登录</p>

            <div className="grid grid-cols-2 gap-3 mb-6">
              {roles.map((role) => (
                <button
                  key={role.key}
                  onClick={() => handleRoleSelect(role.key)}
                  className={`p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                    selectedRole === role.key
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-lg bg-gradient-to-br ${role.color} flex items-center justify-center text-white mb-2`}
                  >
                    {role.icon}
                  </div>
                  <p className="font-semibold text-gray-800">{role.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{role.description}</p>
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  账号
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入账号"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  密码
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入密码"
                    className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 rounded-lg font-semibold text-white transition-all duration-200 bg-gradient-to-r ${selectedRoleInfo?.color} hover:shadow-lg hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100`}
              >
                {loading ? '登录中...' : '登 录'}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-gray-100">
              <p className="text-xs text-gray-400 text-center">
                演示账号：选择对应身份后自动填充，密码：123456
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
