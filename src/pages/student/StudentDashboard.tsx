import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  FileText,
  TrendingUp,
  Calendar,
  Clock,
  ChevronRight,
  Plus,
} from 'lucide-react';
import { RadarChart } from '../../components/charts/RadarChart';
import { useAuthStore } from '../../store/useAuthStore';
import { reportsApi, evaluationsApi, achievementsApi } from '../../services/api';
import { DIMENSIONS, type Evaluation, type Achievement } from '../../../shared/types';

export function StudentDashboard() {
  const { user } = useAuthStore();
  const [report, setReport] = useState<any>(null);
  const [recentEvaluations, setRecentEvaluations] = useState<Evaluation[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        const [reportData, evalData, achievementData] = await Promise.all([
          reportsApi.getStudentReport(user.id),
          evaluationsApi.getStudentEvaluations(user.id),
          achievementsApi.getStudentAchievements(user.id),
        ]);
        setReport(reportData);
        setRecentEvaluations(evalData.slice(0, 5));
        setAchievements(achievementData);
      } catch (err) {
        console.error('加载数据失败', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user]);

  const pendingCount = achievements.filter((a) => a.status === 'pending').length;
  const approvedCount = achievements.filter((a) => a.status === 'approved').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-pulse text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">欢迎回来，{user?.name}</h1>
          <p className="text-gray-500 mt-1">查看你的综合素质评价情况</p>
        </div>
        <div className="text-sm text-gray-500 flex items-center gap-2">
          <Calendar size={16} />
          2024-2025学年第二学期
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">综合素质画像</h2>
            <Link
              to="/student/report"
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
            >
              查看完整报告
              <ChevronRight size={16} />
            </Link>
          </div>
          {report && (
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="w-full md:w-1/2">
                <RadarChart
                  data={report.dimensions.map((d: any) => ({
                    dimension: d.dimension,
                    score: d.score,
                  }))}
                  size={320}
                />
              </div>
              <div className="w-full md:w-1/2 space-y-3">
                {report.dimensions.map((dim: any) => {
                  const dimInfo = DIMENSIONS.find((d) => d.key === dim.dimension);
                  return (
                    <div key={dim.dimension} className="flex items-center gap-3">
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: dimInfo?.color }}
                      />
                      <div className="flex-1">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-600">{dimInfo?.name}</span>
                          <span className="font-medium text-gray-800">{dim.score}分</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${dim.score}%`,
                              backgroundColor: dimInfo?.color,
                            }}
                          />
                        </div>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 flex-shrink-0">
                        {dim.level}
                      </span>
                    </div>
                  );
                })}
                <div className="pt-3 border-t border-gray-100">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">综合得分</span>
                    <span className="text-2xl font-bold text-primary-600">
                      {report.totalScore}分
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    综合等级：<span className="font-medium">{report.overallLevel}</span>
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl p-6 text-white">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Award size={20} />
              </div>
              <div>
                <p className="text-white/80 text-sm">成长事迹</p>
                <p className="text-2xl font-bold">{approvedCount}项已通过</p>
              </div>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/70">待审核：{pendingCount}项</span>
              <Link
                to="/student/achievements"
                className="text-white/90 hover:text-white flex items-center gap-1"
              >
                查看全部 <ChevronRight size={16} />
              </Link>
            </div>
          </div>

          <Link
            to="/student/achievements"
            className="block bg-white rounded-2xl shadow-sm p-6 hover:shadow-md transition-shadow group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center">
                <Plus className="text-amber-500" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-800 group-hover:text-primary-600 transition-colors">
                  上传成长事迹
                </h3>
                <p className="text-sm text-gray-500">记录你的每一次进步</p>
              </div>
              <ChevronRight className="text-gray-300 group-hover:text-primary-500 transition-colors" size={20} />
            </div>
          </Link>

          <div className="bg-white rounded-2xl shadow-sm p-6">
            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-green-500" />
              成长数据
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-blue-50 rounded-xl">
                <p className="text-2xl font-bold text-blue-600">
                  {recentEvaluations.length}
                </p>
                <p className="text-xs text-gray-500 mt-1">评价记录</p>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-xl">
                <p className="text-2xl font-bold text-green-600">{achievements.length}</p>
                <p className="text-xs text-gray-500 mt-1">成长事迹</p>
              </div>
              <div className="text-center p-3 bg-purple-50 rounded-xl">
                <p className="text-2xl font-bold text-purple-600">6</p>
                <p className="text-xs text-gray-500 mt-1">评价维度</p>
              </div>
              <div className="text-center p-3 bg-amber-50 rounded-xl">
                <p className="text-2xl font-bold text-amber-600">{report?.overallLevel || '-'}</p>
                <p className="text-xs text-gray-500 mt-1">综合等级</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">最近评价</h2>
          <Link
            to="/student/report"
            className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
          >
            查看全部
            <ChevronRight size={16} />
          </Link>
        </div>
        <div className="space-y-3">
          {recentEvaluations.map((evaluation) => {
            const dimInfo = DIMENSIONS.find((d) => d.key === evaluation.dimension);
            return (
              <div
                key={evaluation.id}
                className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${dimInfo?.color}20` }}
                >
                  <FileText size={20} style={{ color: dimInfo?.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: `${dimInfo?.color}15`,
                        color: dimInfo?.color,
                      }}
                    >
                      {dimInfo?.name}
                    </span>
                    <h3 className="font-medium text-gray-800 truncate">{evaluation.title}</h3>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5 line-clamp-1">
                    {evaluation.description}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-lg font-bold" style={{ color: dimInfo?.color }}>
                    {evaluation.score}
                    <span className="text-sm font-normal text-gray-400">/{evaluation.maxScore}</span>
                  </p>
                  <p className="text-xs text-gray-400 flex items-center gap-1 justify-end mt-0.5">
                    <Clock size={12} />
                    {new Date(evaluation.createdAt).toLocaleDateString('zh-CN')}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default StudentDashboard;
