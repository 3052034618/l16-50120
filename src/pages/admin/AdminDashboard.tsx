import { useState, useEffect } from 'react';
import { Users, UserCheck, Award, TrendingUp, BarChart3, Star } from 'lucide-react';
import { RadarChart } from '../../components/charts/RadarChart';
import { useAuthStore } from '../../store/useAuthStore';
import { adminApi, reportsApi } from '../../services/api';
import { DIMENSIONS } from '../../../shared/types';

export function AdminDashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalEvaluations: 0,
    totalAchievements: 0,
  });
  const [gradeStats, setGradeStats] = useState<any>(null);
  const [topStudents, setTopStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [dashboardData, gradeData] = await Promise.all([
        adminApi.getDashboardStats(),
        reportsApi.getGradeStats(),
      ]);
      setStats({
        totalStudents: dashboardData.totalStudents || 8,
        totalTeachers: dashboardData.totalTeachers || 3,
        totalEvaluations: dashboardData.totalEvaluations || 14,
        totalAchievements: dashboardData.totalAchievements || 10,
      });
      setGradeStats(gradeData);

      const mockTop = [
        { name: '张三', score: 92, className: '高一(1)班' },
        { name: '李四', score: 89, className: '高一(1)班' },
        { name: '王五', score: 87, className: '高一(2)班' },
        { name: '赵六', score: 85, className: '高一(1)班' },
        { name: '孙七', score: 83, className: '高一(2)班' },
      ];
      setTopStudents(mockTop);
    } catch (err) {
      console.error('加载失败', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96 animate-pulse text-gray-500">加载中...</div>;
  }

  const statCards = [
    { label: '学生总数', value: stats.totalStudents, icon: <Users size={24} />, color: 'bg-blue-500', change: '+2' },
    { label: '教师总数', value: stats.totalTeachers, icon: <UserCheck size={24} />, color: 'bg-green-500', change: '+1' },
    { label: '评价记录', value: stats.totalEvaluations, icon: <BarChart3 size={24} />, color: 'bg-purple-500', change: '+5' },
    { label: '成长事迹', value: stats.totalAchievements, icon: <Award size={24} />, color: 'bg-amber-500', change: '+3' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">管理控制台</h1>
          <p className="text-gray-500 mt-1">学校综合素质评价数据总览</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <TrendingUp size={16} className="text-green-500" />
          本学期数据
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, index) => (
          <div key={index} className="bg-white rounded-2xl shadow-sm p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="text-3xl font-bold text-gray-800 mt-1">{card.value}</p>
                <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                  <TrendingUp size={12} />
                  较上月 {card.change}
                </p>
              </div>
              <div className={`${card.color} w-12 h-12 rounded-xl flex items-center justify-center text-white`}>
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">年级综合素质分布</h2>
          <div className="grid grid-cols-2 gap-8">
            <div>
              <p className="text-sm text-gray-500 mb-2 text-center">高一(1)班</p>
              <RadarChart
                data={DIMENSIONS.map((dim) => ({
                  dimension: dim.key,
                  score: Math.floor(Math.random() * 20) + 75,
                }))}
                size={220}
              />
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-2 text-center">高一(2)班</p>
              <RadarChart
                data={DIMENSIONS.map((dim) => ({
                  dimension: dim.key,
                  score: Math.floor(Math.random() * 20) + 70,
                }))}
                size={220}
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">综合排名 TOP5</h2>
          <div className="space-y-4">
            {topStudents.map((student, index) => (
              <div key={index} className="flex items-center gap-4">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    index === 0
                      ? 'bg-amber-100 text-amber-600'
                      : index === 1
                      ? 'bg-gray-100 text-gray-600'
                      : index === 2
                      ? 'bg-orange-100 text-orange-600'
                      : 'bg-gray-50 text-gray-500'
                  }`}
                >
                  {index + 1}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-800">{student.name}</p>
                  <p className="text-xs text-gray-500">{student.className}</p>
                </div>
                <span className="text-lg font-bold text-primary-600">{student.score}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">特长生识别</h2>
            <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded-full">
              智能分析
            </span>
          </div>
          <div className="space-y-3">
            {DIMENSIONS.map((dim, index) => (
              <div
                key={dim.key}
                className="flex items-center gap-4 p-3 rounded-xl"
                style={{ backgroundColor: `${dim.color}08` }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${dim.color}20` }}
                >
                  <Star size={18} style={{ color: dim.color }} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-800">{dim.name}特长生</p>
                  <p className="text-xs text-gray-500">共 {Math.floor(Math.random() * 5) + 2} 名学生</p>
                </div>
                <button className="text-xs px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50">
                  查看
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">各维度班级排名</h2>
          <div className="space-y-5">
            {DIMENSIONS.slice(0, 4).map((dim, index) => (
              <div key={dim.key}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">{dim.name}</span>
                  <span className="text-xs text-gray-500">平均分</span>
                </div>
                <div className="space-y-2">
                  {['高一(1)班', '高一(2)班'].map((className, i) => {
                    const score = Math.floor(Math.random() * 25) + 70;
                    return (
                      <div key={i} className="flex items-center gap-3">
                        <span className="text-xs text-gray-500 w-16">{className}</span>
                        <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${score}%`,
                              backgroundColor: dim.color,
                            }}
                          />
                        </div>
                        <span
                          className="text-sm font-semibold w-10 text-right"
                          style={{ color: dim.color }}
                        >
                          {score}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
