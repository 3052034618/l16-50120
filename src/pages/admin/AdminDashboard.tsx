import { useState, useEffect, useCallback } from 'react';
import { Users, UserCheck, Award, TrendingUp, BarChart3, Star, RefreshCw, AlertCircle, Trophy } from 'lucide-react';
import { RadarChart } from '../../components/charts/RadarChart';
import { useAuthStore } from '../../store/useAuthStore';
import { adminApi } from '../../services/api';
import { DIMENSIONS, type EvaluationDimension, type TalentStudent } from '../../../shared/types';

interface AdminStatsData {
  totalStudents: number;
  totalTeachers: number;
  totalClasses: number;
  totalEvaluations: number;
  totalAchievements: number;
  pendingAchievements: number;
  talentCount: number;
  talentsByDimension: Record<EvaluationDimension, number>;
  topStudents: Array<{
    studentId: string;
    name: string;
    className: string;
    score: number;
  }>;
  classStats: Array<{
    classId: string;
    className: string;
    studentCount: number;
    overallAverage: number;
    averageScores: Record<EvaluationDimension, number>;
    distribution: {
      excellent: number;
      good: number;
      average: number;
      needsImprovement: number;
    };
  }>;
  gradeDistribution: Array<{
    grade: string;
    gradeId: string;
    count: number;
    avgScore: number;
  }>;
  dimensionStats: Record<EvaluationDimension, { avg: number; max: number; min: number }>;
}

export function AdminDashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<AdminStatsData | null>(null);
  const [talents, setTalents] = useState<TalentStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [statsData, talentsData] = await Promise.all([
        adminApi.getDashboardStats(),
        adminApi.getTalents(),
      ]);
      setStats(statsData);
      setTalents(talentsData || []);
    } catch (err) {
      console.error('加载失败', err);
      setLoadError(err?.message || '加载统计数据失败，请点击重试');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-8 w-48 bg-gray-200 rounded-lg animate-pulse mb-2"></div>
            <div className="h-5 w-56 bg-gray-200 rounded animate-pulse"></div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-white rounded-2xl shadow-sm p-5">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="h-4 w-16 bg-gray-200 rounded animate-pulse mb-3"></div>
                  <div className="h-9 w-20 bg-gray-200 rounded animate-pulse mb-2"></div>
                  <div className="h-3 w-16 bg-gray-200 rounded animate-pulse"></div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-gray-200 animate-pulse"></div>
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm p-6">
            <div className="h-6 w-40 bg-gray-200 rounded animate-pulse mb-4"></div>
            <div className="grid grid-cols-2 gap-8">
              <div className="h-56 bg-gray-100 rounded-xl animate-pulse"></div>
              <div className="h-56 bg-gray-100 rounded-xl animate-pulse"></div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <div className="h-6 w-32 bg-gray-200 rounded animate-pulse mb-4"></div>
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse"></div>
                  <div className="flex-1 space-y-1">
                    <div className="h-4 w-24 bg-gray-200 rounded animate-pulse"></div>
                    <div className="h-3 w-20 bg-gray-200 rounded animate-pulse"></div>
                  </div>
                  <div className="h-6 w-10 bg-gray-200 rounded animate-pulse"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="text-center text-gray-400 pt-4">
          <RefreshCw size={20} className="animate-spin inline mr-2" />
          正在加载大盘数据...
        </div>
      </div>
    );
  }

  if (loadError || !stats) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="bg-red-50 rounded-full p-6 mb-6">
          <AlertCircle size={48} className="text-red-500" />
        </div>
        <h3 className="text-xl font-semibold text-gray-800 mb-2">加载失败</h3>
        <p className="text-gray-500 mb-6 max-w-md text-center">{loadError || '无法获取统计数据'}</p>
        <button
          onClick={loadData}
          className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-medium transition-colors flex items-center gap-2"
        >
          <RefreshCw size={18} />
          重新加载
        </button>
      </div>
    );
  }

  const statCards = [
    { label: '学生总数', value: stats.totalStudents, icon: <Users size={24} />, color: 'bg-blue-500', hint: `${stats.totalClasses}个班级` },
    { label: '教师总数', value: stats.totalTeachers, icon: <UserCheck size={24} />, color: 'bg-green-500', hint: '在职教职工' },
    { label: '评价记录', value: stats.totalEvaluations, icon: <BarChart3 size={24} />, color: 'bg-purple-500', hint: '教师录入评价' },
    { label: '已通过事迹', value: stats.totalAchievements, icon: <Award size={24} />, color: 'bg-amber-500', hint: `${stats.pendingAchievements}项待审核` },
  ];

  const getRankBadgeClass = (index: number) => {
    if (index === 0) return 'bg-gradient-to-br from-amber-400 to-amber-500 text-white';
    if (index === 1) return 'bg-gradient-to-br from-gray-300 to-gray-400 text-white';
    if (index === 2) return 'bg-gradient-to-br from-orange-300 to-orange-400 text-white';
    return 'bg-gray-100 text-gray-500';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">管理控制台</h1>
          <p className="text-gray-500 mt-1">学校综合素质评价数据总览 · 基于真实评价计算</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-200 shadow-sm hover:border-primary-300 hover:bg-primary-50 transition-all text-sm text-gray-600"
          >
            <RefreshCw size={16} />
            刷新数据
          </button>
          <div className="flex items-center gap-2 text-sm text-gray-500 bg-green-50 px-4 py-2 rounded-xl">
            <TrendingUp size={16} className="text-green-500" />
            本学期数据
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, index) => (
          <div
            key={index}
            className="bg-white rounded-2xl shadow-sm p-5 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="text-3xl font-bold text-gray-800 mt-1">{card.value}</p>
                <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                  {card.hint}
                </p>
              </div>
              <div className={`${card.color} w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-sm`}>
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">班级综合素质对比</h2>
            <div className="flex items-center gap-1 text-xs text-gray-400">
              <Trophy size={14} className="text-amber-500 mr-1" />
              六维平均分雷达图
            </div>
          </div>
          {stats.classStats.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <BarChart3 size={48} className="mx-auto mb-4 opacity-30" />
              <p>暂无班级数据</p>
            </div>
          ) : (
            <div className={`grid gap-8 ${stats.classStats.length === 1 ? 'grid-cols-1 max-w-md mx-auto' : stats.classStats.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {stats.classStats.map((cls) => (
                <div key={cls.classId} className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <p className="text-sm font-semibold text-gray-700">{cls.className}</p>
                    <span className="text-xs px-2 py-0.5 bg-primary-100 text-primary-700 rounded-full">
                      {cls.overallAverage}分
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mb-3">{cls.studentCount}名学生</p>
                  <RadarChart
                    data={DIMENSIONS.map((dim) => ({
                      dimension: dim.key,
                      score: cls.averageScores[dim.key] || 0,
                    }))}
                    size={stats.classStats.length === 1 ? 260 : 220}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">综合排名 TOP5</h2>
            <span className="text-xs px-2 py-1 bg-amber-100 text-amber-700 rounded-full">
              特长生 {stats.talentCount}人
            </span>
          </div>
          {stats.topStudents.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Trophy size={48} className="mx-auto mb-4 opacity-30" />
              <p>暂无排名数据</p>
            </div>
          ) : (
            <div className="space-y-4">
              {stats.topStudents.slice(0, 5).map((student, index) => (
                <div key={student.studentId} className="flex items-center gap-4">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shadow-sm ${getRankBadgeClass(index)}`}
                  >
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 truncate">{student.name}</p>
                    <p className="text-xs text-gray-500">{student.className}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-primary-600">{student.score}</span>
                    <span className="text-xs text-gray-400 ml-0.5">分</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">特长生识别</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded-full">
                共 {talents.length} 名特长生
              </span>
              <span className="text-xs text-gray-400">基于六维得分≥90分</span>
            </div>
          </div>
          <div className="space-y-3">
            {DIMENSIONS.map((dim) => {
              const talentCount = stats.talentsByDimension?.[dim.key] || 0;
              const studentsInDim = talents.filter(t => t.talentDimensions.includes(dim.key));
              return (
                <div
                  key={dim.key}
                  className="flex items-center gap-4 p-3 rounded-xl transition-all hover:shadow-sm"
                  style={{ backgroundColor: `${dim.color}08` }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${dim.color}20` }}
                  >
                    <Star size={18} style={{ color: dim.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-800">{dim.name}特长生</p>
                      {talentCount > 0 && (
                        <span
                          className="text-xs px-1.5 py-0.5 rounded font-medium"
                          style={{ backgroundColor: `${dim.color}20`, color: dim.color }}
                        >
                          {talentCount} 名
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-0.5">
                      {studentsInDim.length > 0
                        ? studentsInDim.slice(0, 3).map(s => s.studentName).join('、') + (studentsInDim.length > 3 ? ` 等${studentsInDim.length}人` : '')
                        : '暂无特长生，需该维度评分≥90分'
                      }
                    </p>
                  </div>
                  {talentCount > 0 && (
                    <div className="text-xs text-gray-500 flex-shrink-0">
                      平均分 {stats.dimensionStats?.[dim.key]?.avg?.toFixed(1) || '--'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">各维度班级排名</h2>
            <span className="text-xs text-gray-400">按维度平均分排序</span>
          </div>
          <div className="space-y-5">
            {DIMENSIONS.slice(0, 4).map((dim) => {
              const sortedClasses = [...(stats.classStats || [])]
                .map(cls => ({
                  classId: cls.classId,
                  className: cls.className,
                  score: cls.averageScores[dim.key] || 0,
                }))
                .sort((a, b) => b.score - a.score);

              return (
                <div key={dim.key}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-6 h-6 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${dim.color}15` }}
                      >
                        <Star size={12} style={{ color: dim.color }} />
                      </div>
                      <span className="text-sm font-medium text-gray-700">{dim.name}</span>
                    </div>
                    <span className="text-xs text-gray-400">校均 {stats.dimensionStats?.[dim.key]?.avg?.toFixed(1) || '--'}</span>
                  </div>
                  <div className="space-y-2">
                    {sortedClasses.length === 0 ? (
                      <p className="text-xs text-gray-400 py-2 text-center">暂无班级数据</p>
                    ) : (
                      sortedClasses.map((cls, i) => (
                        <div key={cls.classId} className="flex items-center gap-3">
                          <div className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                            style={{
                              backgroundColor: i === 0 ? `${dim.color}25` : 'transparent',
                              color: i === 0 ? dim.color : '#9ca3af',
                            }}
                          >
                            {i + 1}
                          </div>
                          <span className="text-xs text-gray-500 w-20 flex-shrink-0 truncate">{cls.className}</span>
                          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden min-w-0">
                            <div
                              className="h-full rounded-full transition-all duration-700"
                              style={{
                                width: `${Math.min(100, cls.score || 0)}%`,
                                backgroundColor: dim.color,
                              }}
                            />
                          </div>
                          <span
                            className="text-sm font-semibold w-12 text-right flex-shrink-0"
                            style={{ color: dim.color }}
                          >
                            {cls.score.toFixed(1)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {stats.gradeDistribution && stats.gradeDistribution.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">年级分布概览</h2>
            <span className="text-xs text-gray-400">按年级维度统计</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stats.gradeDistribution.map((g) => (
              <div key={g.gradeId} className="border border-gray-100 rounded-xl p-4 hover:border-primary-200 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold text-gray-800">{g.grade}</span>
                  <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                    {g.count} 人
                  </span>
                </div>
                <div className="flex items-end gap-2">
                  <span className="text-3xl font-bold text-primary-600">{g.avgScore}</span>
                  <span className="text-xs text-gray-400 mb-1">综合平均分</span>
                </div>
                <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full transition-all duration-700"
                    style={{ width: `${Math.min(100, g.avgScore)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
