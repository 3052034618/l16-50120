import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users,
  UserCheck,
  Award,
  TrendingUp,
  BarChart3,
  Star,
  RefreshCw,
  AlertCircle,
  Trophy,
  X,
  Filter,
  ChevronDown,
  FileText,
  GraduationCap,
  ListOrdered,
  BarChart2,
  LineChart as TrendingLine,
  BarChartHorizontal,
  CalendarDays,
} from 'lucide-react';
import { RadarChart } from '../../components/charts/RadarChart';
import { useAuthStore } from '../../store/useAuthStore';
import { adminApi, trendsApi } from '../../services/api';
import {
  DIMENSIONS,
  type EvaluationDimension,
  type TalentStudent,
  type ClassInfo,
  type Evaluation,
  type Achievement,
  type TrendData,
  type TrendGranularity,
  type TrendPoint,
} from '../../../shared/types';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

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
    gradeId?: string;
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

interface ClassDetailData {
  classInfo: ClassInfo;
  students: Array<{ id: string; name: string; className: string }>;
  studentStats: Array<{
    id: string;
    name: string;
    studentNo: string;
    evaluationCount: number;
    avgScores: Record<string, number>;
  }>;
  totalEvaluations: number;
  totalApprovedAchievements: number;
  evaluations: Evaluation[];
  achievements: Achievement[];
  evaluationsByDimension: Record<string, Evaluation[]>;
  achievementsByDimension: Record<string, Achievement[]>;
}

export function AdminDashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<AdminStatsData | null>(null);
  const [talents, setTalents] = useState<TalentStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedGradeId, setSelectedGradeId] = useState<string>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [showGradeFilter, setShowGradeFilter] = useState(false);
  const [showClassFilter, setShowClassFilter] = useState(false);

  const [showClassDetail, setShowClassDetail] = useState(false);
  const [classDetail, setClassDetail] = useState<ClassDetailData | null>(null);
  const [loadingClassDetail, setLoadingClassDetail] = useState(false);
  const [classDetailTab, setClassDetailTab] = useState<'overview' | 'evaluations' | 'achievements'>('overview');

  const [activeTab, setActiveTab] = useState<'overview' | 'trends'>('overview');
  const [trendGranularity, setTrendGranularity] = useState<'month' | 'semester'>('month');
  const [trendScope, setTrendScope] = useState<'school' | 'grade' | 'class'>('school');
  const [trendScopeId, setTrendScopeId] = useState<string>('');
  const [trendGradeId, setTrendGradeId] = useState<string>('all');
  const [trendClassId, setTrendClassId] = useState<string>('all');
  const [trendData, setTrendData] = useState<TrendData | null>(null);
  const [trendLoading, setTrendLoading] = useState(false);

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

  const loadTrendData = useCallback(async () => {
    if (activeTab !== 'trends' || !stats) return;
    setTrendLoading(true);
    try {
      let effectiveScope = trendScope;
      let effectiveScopeId = trendScopeId;

      if (effectiveScope !== 'school' && (!effectiveScopeId || effectiveScopeId === 'all')) {
        effectiveScope = 'school';
        effectiveScopeId = '';
      }

      const params: any = {
        granularity: trendGranularity,
        scope: effectiveScope,
      };
      if (effectiveScope !== 'school' && effectiveScopeId) {
        params.scopeId = effectiveScopeId;
      }

      const data = await trendsApi.getTrend(params);
      setTrendData(data);
    } catch (err) {
      console.error('加载趋势数据失败', err);
      setTrendData(null);
    } finally {
      setTrendLoading(false);
    }
  }, [activeTab, stats, trendGranularity, trendScope, trendScopeId]);

  useEffect(() => {
    loadTrendData();
  }, [loadTrendData]);

  useEffect(() => {
    if (trendScope === 'grade') {
      setTrendScopeId(trendGradeId === 'all' ? '' : trendGradeId);
    } else if (trendScope === 'class') {
      setTrendScopeId(trendClassId === 'all' ? '' : trendClassId);
    } else {
      setTrendScopeId('');
    }
  }, [trendScope, trendGradeId, trendClassId]);

  const loadClassDetail = useCallback(async (classId: string) => {
    setLoadingClassDetail(true);
    setShowClassDetail(true);
    setClassDetail(null);
    setClassDetailTab('overview');
    try {
      const data = await adminApi.getClassDetail(classId);
      setClassDetail(data);
    } catch (err) {
      console.error('加载班级详情失败', err);
    } finally {
      setLoadingClassDetail(false);
    }
  }, []);

  const uniqueGrades = useMemo(() => {
    if (!stats?.gradeDistribution) return [];
    return stats.gradeDistribution;
  }, [stats]);

  const classIdToGradeId = useMemo(() => {
    const map = new Map<string, string>();
    if (stats?.classStats) {
      stats.classStats.forEach(c => {
        if (c.gradeId) map.set(c.classId, c.gradeId);
      });
    }
    return map;
  }, [stats]);

  const classNameToClassId = useMemo(() => {
    const map = new Map<string, string>();
    if (stats?.classStats) {
      stats.classStats.forEach(c => map.set(c.className, c.classId));
    }
    return map;
  }, [stats]);

  const filteredClassStats = useMemo(() => {
    if (!stats?.classStats) return [];
    let result = stats.classStats;
    if (selectedGradeId !== 'all') {
      result = result.filter(cls => cls.gradeId === selectedGradeId);
    }
    if (selectedClassId !== 'all') {
      result = result.filter(c => c.classId === selectedClassId);
    }
    return result;
  }, [stats, selectedGradeId, selectedClassId]);

  const filteredTopStudents = useMemo(() => {
    if (!stats?.topStudents) return [];
    let result = stats.topStudents;
    if (selectedClassId !== 'all') {
      result = result.filter(s => classNameToClassId.get(s.className) === selectedClassId);
    } else if (selectedGradeId !== 'all') {
      result = result.filter(s => {
        const clsId = classNameToClassId.get(s.className);
        return clsId ? classIdToGradeId.get(clsId) === selectedGradeId : false;
      });
    }
    return result;
  }, [stats, selectedClassId, selectedGradeId, classNameToClassId, classIdToGradeId]);

  const filteredTalents = useMemo(() => {
    if (!talents) return [];
    let result = talents;
    if (selectedClassId !== 'all') {
      result = result.filter(t => classNameToClassId.get(t.className) === selectedClassId);
    } else if (selectedGradeId !== 'all') {
      result = result.filter(t => {
        const clsId = classNameToClassId.get(t.className);
        return clsId ? classIdToGradeId.get(clsId) === selectedGradeId : false;
      });
    }
    return result;
  }, [talents, selectedClassId, selectedGradeId, classNameToClassId, classIdToGradeId]);

  const allClasses = stats?.classStats || [];

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return `${d.getMonth() + 1}月${d.getDate()}日`;
    } catch {
      return dateStr;
    }
  };

  const getRankBadgeClass = (index: number) => {
    if (index === 0) return 'bg-gradient-to-br from-amber-400 to-amber-500 text-white';
    if (index === 1) return 'bg-gradient-to-br from-gray-300 to-gray-400 text-white';
    if (index === 2) return 'bg-gradient-to-br from-orange-300 to-orange-400 text-white';
    return 'bg-gray-100 text-gray-500';
  };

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

  return (
    <div className="space-y-6 relative">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">管理控制台</h1>
          <p className="text-gray-500 mt-1">学校综合素质评价数据总览 · 基于真实评价计算</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <button
              onClick={() => { setShowGradeFilter(!showGradeFilter); setShowClassFilter(false); }}
              className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-200 shadow-sm hover:border-primary-300 transition-colors text-sm"
            >
              <Filter size={14} className="text-gray-400" />
              <span className="text-gray-500">年级：</span>
              <span className="font-medium text-gray-800">
                {selectedGradeId === 'all' ? '全部年级' : uniqueGrades.find(g => g.gradeId === selectedGradeId)?.grade}
              </span>
              <ChevronDown size={14} className={`text-gray-400 transition-transform ${showGradeFilter ? 'rotate-180' : ''}`} />
            </button>
            {showGradeFilter && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl border border-gray-200 shadow-lg z-50 overflow-hidden">
                <button
                  onClick={() => { setSelectedGradeId('all'); setShowGradeFilter(false); }}
                  className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 ${selectedGradeId === 'all' ? 'bg-primary-50 text-primary-600 font-medium' : 'text-gray-700'}`}
                >
                  全部年级
                </button>
                {uniqueGrades.map(g => (
                  <button
                    key={g.gradeId}
                    onClick={() => { setSelectedGradeId(g.gradeId); setShowGradeFilter(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 ${selectedGradeId === g.gradeId ? 'bg-primary-50 text-primary-600 font-medium' : 'text-gray-700'}`}
                  >
                    {g.grade}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => { setShowClassFilter(!showClassFilter); setShowGradeFilter(false); }}
              className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-200 shadow-sm hover:border-primary-300 transition-colors text-sm"
            >
              <GraduationCap size={14} className="text-gray-400" />
              <span className="text-gray-500">班级：</span>
              <span className="font-medium text-gray-800">
                {selectedClassId === 'all' ? '全部班级' : allClasses.find(c => c.classId === selectedClassId)?.className}
              </span>
              <ChevronDown size={14} className={`text-gray-400 transition-transform ${showClassFilter ? 'rotate-180' : ''}`} />
            </button>
            {showClassFilter && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl border border-gray-200 shadow-lg z-50 overflow-hidden max-h-72 overflow-y-auto">
                <button
                  onClick={() => { setSelectedClassId('all'); setShowClassFilter(false); }}
                  className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 ${selectedClassId === 'all' ? 'bg-primary-50 text-primary-600 font-medium' : 'text-gray-700'}`}
                >
                  全部班级
                </button>
                {allClasses.map(c => (
                  <button
                    key={c.classId}
                    onClick={() => { setSelectedClassId(c.classId); setShowClassFilter(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 ${selectedClassId === c.classId ? 'bg-primary-50 text-primary-600 font-medium' : 'text-gray-700'}`}
                  >
                    {c.className}
                  </button>
                ))}
              </div>
            )}
          </div>

          {(selectedGradeId !== 'all' || selectedClassId !== 'all') && (
            <button
              onClick={() => { setSelectedGradeId('all'); setSelectedClassId('all'); }}
              className="text-sm text-gray-400 hover:text-primary-600 underline"
            >
              清除筛选
            </button>
          )}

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

      <div className="inline-flex items-center gap-1 p-1 bg-gray-100 rounded-2xl shadow-sm">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium transition-all ${
            activeTab === 'overview'
              ? 'bg-white text-primary-600 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <BarChart3 size={16} />
          数据概览
        </button>
        <button
          onClick={() => setActiveTab('trends')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium transition-all ${
            activeTab === 'trends'
              ? 'bg-white text-primary-600 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <TrendingLine size={16} />
          趋势分析
        </button>
      </div>

      {activeTab === 'overview' && (
        <>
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
            <div>
              <h2 className="text-lg font-semibold text-gray-800">班级综合素质对比</h2>
              <p className="text-xs text-gray-400 mt-0.5">点击班级卡片可查看详细评价来源和事迹构成</p>
            </div>
            <div className="flex items-center gap-1 text-xs text-gray-400">
              <Trophy size={14} className="text-amber-500 mr-1" />
              六维平均分雷达图
            </div>
          </div>
          {filteredClassStats.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <BarChart3 size={48} className="mx-auto mb-4 opacity-30" />
              <p>暂无符合筛选条件的班级数据</p>
            </div>
          ) : (
            <div className={`grid gap-6 ${filteredClassStats.length === 1 ? 'grid-cols-1 max-w-md mx-auto' : filteredClassStats.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {filteredClassStats.map((cls) => (
                <div
                  key={cls.classId}
                  onClick={() => loadClassDetail(cls.classId)}
                  className="text-center p-4 rounded-xl border-2 border-transparent hover:border-primary-200 hover:bg-primary-50/30 cursor-pointer transition-all group"
                >
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <p className="text-sm font-bold text-gray-700 group-hover:text-primary-700">{cls.className}</p>
                  </div>
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <span className="text-xs px-2 py-0.5 bg-primary-100 text-primary-700 rounded-full">
                      {cls.overallAverage}分
                    </span>
                    <span className="text-xs text-gray-400">
                      {cls.studentCount}人
                    </span>
                  </div>
                  <div className="flex justify-center">
                    <RadarChart
                      data={DIMENSIONS.map((dim) => ({
                        dimension: dim.key,
                        score: cls.averageScores[dim.key] || 0,
                      }))}
                      size={filteredClassStats.length === 1 ? 260 : 200}
                    />
                  </div>
                  <div className="mt-3 text-xs text-primary-500 font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                    查看详情
                    <BarChart2 size={12} />
                  </div>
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
          {filteredTopStudents.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Trophy size={48} className="mx-auto mb-4 opacity-30" />
              <p>暂无排名数据</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTopStudents.slice(0, 5).map((student, index) => (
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
                共 {filteredTalents.length} 名特长生
              </span>
              <span className="text-xs text-gray-400">基于六维得分≥90分</span>
            </div>
          </div>
          <div className="space-y-3">
            {DIMENSIONS.map((dim) => {
              const talentCount = stats.talentsByDimension?.[dim.key] || 0;
              const studentsInDim = filteredTalents.filter(t => t.talentDimensions.includes(dim.key));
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
                      校均 {stats.dimensionStats?.[dim.key]?.avg?.toFixed(1) || '--'}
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
              const sortedClasses = [...filteredClassStats]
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
                      sortedClasses.slice(0, 3).map((cls, i) => (
                        <div
                          key={cls.classId}
                          className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 rounded-lg px-2 py-1 -mx-2"
                          onClick={() => loadClassDetail(cls.classId)}
                        >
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
        </>
      )}

      {activeTab === 'trends' && (
        <>
          <div className="flex items-center justify-between flex-wrap gap-4 bg-white rounded-2xl shadow-sm p-4">
            <div className="flex items-center gap-2">
              <CalendarDays size={16} className="text-gray-400" />
              <span className="text-sm text-gray-500 mr-2">粒度：</span>
              <div className="inline-flex items-center gap-1 p-1 bg-gray-100 rounded-xl">
                <button
                  onClick={() => setTrendGranularity('month')}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    trendGranularity === 'month'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  按月
                </button>
                <button
                  onClick={() => setTrendGranularity('semester')}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    trendGranularity === 'semester'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  按学期
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <BarChartHorizontal size={16} className="text-gray-400" />
              <span className="text-sm text-gray-500 mr-2">范围：</span>
              <div className="inline-flex items-center gap-1 p-1 bg-gray-100 rounded-xl">
                <button
                  onClick={() => { setTrendScope('school'); setTrendGradeId('all'); setTrendClassId('all'); }}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    trendScope === 'school'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  全校
                </button>
                <button
                  onClick={() => { setTrendScope('grade'); setTrendClassId('all'); }}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    trendScope === 'grade'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  按年级
                </button>
                <button
                  onClick={() => { setTrendScope('class'); setTrendGradeId('all'); }}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    trendScope === 'class'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  按班级
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {trendScope === 'grade' && (
                <select
                  value={trendGradeId}
                  onChange={(e) => setTrendGradeId(e.target.value)}
                  className="px-4 py-2 bg-white rounded-xl border border-gray-200 shadow-sm text-sm focus:outline-none focus:border-primary-300"
                >
                  <option value="all">全部年级</option>
                  {(stats.gradeDistribution || []).map((g) => (
                    <option key={g.gradeId} value={g.gradeId}>{g.grade}</option>
                  ))}
                </select>
              )}
              {trendScope === 'class' && (
                <select
                  value={trendClassId}
                  onChange={(e) => setTrendClassId(e.target.value)}
                  className="px-4 py-2 bg-white rounded-xl border border-gray-200 shadow-sm text-sm focus:outline-none focus:border-primary-300"
                >
                  <option value="all">全部班级</option>
                  {(stats.classStats || []).map((c) => (
                    <option key={c.classId} value={c.classId}>{c.className}</option>
                  ))}
                </select>
              )}
              <button
                onClick={loadTrendData}
                className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-200 shadow-sm hover:border-primary-300 hover:bg-primary-50 transition-all text-sm text-gray-600"
              >
                <RefreshCw size={16} className={trendLoading ? 'animate-spin' : ''} />
                刷新
              </button>
            </div>
          </div>

          {trendLoading ? (
            <div className="flex items-center justify-center py-24 bg-white rounded-2xl shadow-sm">
              <div className="text-center text-gray-400">
                <RefreshCw size={32} className="animate-spin mx-auto mb-4" />
                <p>正在加载趋势数据...</p>
              </div>
            </div>
          ) : !trendData || trendData.points.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl shadow-sm">
              <AlertCircle size={48} className="text-gray-300 mb-4" />
              <p className="text-gray-400">暂无数据</p>
              <p className="text-xs text-gray-300 mt-1">请切换范围或稍后重试</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-800">六维平均分趋势</h2>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {trendData.scopeName} · {trendGranularity === 'month' ? '月度趋势' : '学期趋势'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <TrendingLine size={14} className="text-primary-500 mr-1" />
                      折线图
                    </div>
                  </div>
                  <div style={{ height: 360 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendData.points.map((p) => ({
                        periodLabel: p.periodLabel,
                        moral: p.dimensionAverages.moral,
                        intellectual: p.dimensionAverages.intellectual,
                        physical: p.dimensionAverages.physical,
                        aesthetic: p.dimensionAverages.aesthetic,
                        labor: p.dimensionAverages.labor,
                        innovation: p.dimensionAverages.innovation,
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="periodLabel" tick={{ fontSize: 12, fill: '#9ca3af' }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#9ca3af' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '12px',
                            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                          }}
                        />
                        <Legend />
                        {DIMENSIONS.map((dim, i) => (
                          <Line
                            key={dim.key}
                            type="monotone"
                            dataKey={dim.key}
                            name={dim.name}
                            stroke={dim.color}
                            strokeWidth={2}
                            dot={{ r: 4 }}
                            activeDot={{ r: 6 }}
                          />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-800">评价与事迹数量</h2>
                      <p className="text-xs text-gray-400 mt-0.5">数量变化趋势</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <BarChartHorizontal size={14} className="text-blue-500 mr-1" />
                      柱状图
                    </div>
                  </div>
                  <div style={{ height: 360 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={trendData.points.map((p) => ({
                        periodLabel: p.periodLabel,
                        evaluationCount: p.evaluationCount,
                        achievementCount: p.achievementCount,
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="periodLabel" tick={{ fontSize: 12, fill: '#9ca3af' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '12px',
                            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                          }}
                        />
                        <Legend />
                        <Bar dataKey="evaluationCount" name="评价数" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="achievementCount" name="事迹数" fill="#10B981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-800">详细数据</h2>
                  <span className="text-xs text-gray-400">共 {trendData.points.length} 个周期</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100">
                        <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 whitespace-nowrap">周期</th>
                        <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 whitespace-nowrap">总平均分</th>
                        {DIMENSIONS.map((dim) => (
                          <th
                            key={dim.key}
                            className="text-right py-3 px-3 text-xs font-medium whitespace-nowrap"
                            style={{ color: dim.color }}
                          >
                            {dim.name}
                          </th>
                        ))}
                        <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 whitespace-nowrap">评价数</th>
                        <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 whitespace-nowrap">事迹数</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trendData.points.map((point, idx) => (
                        <tr key={idx} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                          <td className="py-3 px-3 text-gray-700 font-medium whitespace-nowrap">{point.periodLabel}</td>
                          <td className="text-right py-3 px-3 font-semibold text-primary-600">{point.overallAverage.toFixed(1)}</td>
                          {DIMENSIONS.map((dim) => (
                            <td
                              key={dim.key}
                              className="text-right py-3 px-3 font-medium"
                              style={{ color: dim.color }}
                            >
                              {(point.dimensionAverages[dim.key] || 0).toFixed(1)}
                            </td>
                          ))}
                          <td className="text-right py-3 px-3 text-blue-600 font-medium">{point.evaluationCount}</td>
                          <td className="text-right py-3 px-3 text-green-600 font-medium">{point.achievementCount}</td>
                        </tr>
                      ))}
                      {trendData.points.length > 0 && (() => {
                        const avg = (key: keyof TrendPoint['dimensionAverages']) =>
                          trendData.points.reduce((sum, p) => sum + (p.dimensionAverages[key] || 0), 0) / trendData.points.length;
                        const totalEval = trendData.points.reduce((sum, p) => sum + p.evaluationCount, 0);
                        const totalAch = trendData.points.reduce((sum, p) => sum + p.achievementCount, 0);
                        const overallAvg = trendData.points.reduce((sum, p) => sum + p.overallAverage, 0) / trendData.points.length;
                        return (
                          <tr className="bg-gray-50 font-semibold">
                            <td className="py-3 px-3 text-gray-700 whitespace-nowrap">合计/平均</td>
                            <td className="text-right py-3 px-3 text-primary-600">{overallAvg.toFixed(1)}</td>
                            {DIMENSIONS.map((dim) => (
                              <td
                                key={dim.key}
                                className="text-right py-3 px-3"
                                style={{ color: dim.color }}
                              >
                                {avg(dim.key).toFixed(1)}
                              </td>
                            ))}
                            <td className="text-right py-3 px-3 text-blue-600">{totalEval}</td>
                            <td className="text-right py-3 px-3 text-green-600">{totalAch}</td>
                          </tr>
                        );
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {showClassDetail && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col animate-scale-in">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10 rounded-t-2xl">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold text-gray-800">班级详情</h2>
                  {classDetail && (
                    <div className="flex gap-2">
                      <span className="text-xs px-2.5 py-1 bg-primary-100 text-primary-700 rounded-full">
                        {classDetail.classInfo.name}
                      </span>
                      <span className="text-xs px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full">
                        {classDetail.students.length} 名学生
                      </span>
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">查看评价来源和事迹构成，方便核对统计口径</p>
              </div>
              <button
                onClick={() => setShowClassDetail(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors p-2"
              >
                <X size={20} />
              </button>
            </div>

            {loadingClassDetail ? (
              <div className="flex-1 flex items-center justify-center p-20">
                <div className="text-center text-gray-400">
                  <RefreshCw size={32} className="animate-spin mx-auto mb-4" />
                  <p>正在加载班级详情...</p>
                </div>
              </div>
            ) : !classDetail ? (
              <div className="flex-1 flex items-center justify-center p-20">
                <div className="text-center text-gray-400">
                  <AlertCircle size={48} className="mx-auto mb-4 opacity-40" />
                  <p>加载失败，请关闭重试</p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex gap-1 p-2 bg-gray-50 border-b border-gray-100 mx-5 mt-4 mb-0 rounded-xl w-auto">
                  {[
                    { key: 'overview', label: '维度构成', icon: <ListOrdered size={14} /> },
                    { key: 'evaluations', label: '评价明细', icon: <FileText size={14} />, count: classDetail.totalEvaluations },
                    { key: 'achievements', label: '事迹构成', icon: <Award size={14} />, count: classDetail.totalApprovedAchievements },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setClassDetailTab(tab.key as any)}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                        classDetailTab === tab.key
                          ? 'bg-white text-primary-600 shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      {tab.icon}
                      {tab.label}
                      {tab.count !== undefined && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                          classDetailTab === tab.key ? 'bg-primary-100 text-primary-600' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {tab.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                  {classDetailTab === 'overview' && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {DIMENSIONS.map((dim) => {
                          const evalCount = classDetail.evaluationsByDimension[dim.key]?.length || 0;
                          const achCount = classDetail.achievementsByDimension[dim.key]?.length || 0;
                          const totalBonus = (classDetail.achievementsByDimension[dim.key] || [])
                            .reduce((sum, a) => sum + (a.scoreBonus || 0), 0);
                          return (
                            <div
                              key={dim.key}
                              className="rounded-xl p-4 border"
                              style={{
                                borderColor: `${dim.color}30`,
                                backgroundColor: `${dim.color}08`,
                              }}
                            >
                              <div className="flex items-center gap-2 mb-3">
                                <div
                                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                                  style={{ backgroundColor: `${dim.color}20` }}
                                >
                                  <Star size={14} style={{ color: dim.color }} />
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-800 text-sm">{dim.name}</p>
                                  <p className="text-[10px] text-gray-400">评价+事迹构成</p>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <div className="flex justify-between text-xs">
                                  <span className="text-gray-500">评价记录</span>
                                  <span
                                    className="font-semibold"
                                    style={{ color: dim.color }}
                                  >
                                    {evalCount} 条
                                  </span>
                                </div>
                                <div className="flex justify-between text-xs">
                                  <span className="text-gray-500">已通过事迹</span>
                                  <span className="font-semibold text-green-600">
                                    {achCount} 项
                                  </span>
                                </div>
                                <div className="flex justify-between text-xs pt-1 border-t"
                                  style={{ borderColor: `${dim.color}20` }}
                                >
                                  <span className="text-gray-500">事迹加分合计</span>
                                  <span className="font-bold text-green-700">
                                    +{totalBonus} 分
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="border-t border-gray-100 pt-6">
                        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                          <GraduationCap size={18} className="text-primary-500" />
                          学生评价概况
                        </h3>
                        <div className="space-y-2">
                          {classDetail.studentStats.map((s) => (
                            <div
                              key={s.id}
                              className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                            >
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                                {s.name.charAt(0)}
                              </div>
                              <div className="w-16">
                                <p className="text-sm font-medium text-gray-800">{s.name}</p>
                                <p className="text-[10px] text-gray-400">{s.studentNo}</p>
                              </div>
                              <div className="flex-1 flex gap-1 min-w-0 overflow-x-auto">
                                {DIMENSIONS.map(dim => {
                                  const score = s.avgScores[dim.key] || 0;
                                  return (
                                    <div
                                      key={dim.key}
                                      className="flex-shrink-0 w-16 text-center"
                                      title={`${dim.name}: ${score}分`}
                                    >
                                      <div className="w-14 h-1.5 bg-gray-200 rounded-full overflow-hidden mx-auto mb-1">
                                        <div
                                          className="h-full rounded-full"
                                          style={{
                                            width: `${score}%`,
                                            backgroundColor: dim.color,
                                          }}
                                        />
                                      </div>
                                      <p className="text-[10px] font-medium"
                                        style={{ color: score > 0 ? dim.color : '#9ca3af' }}
                                      >
                                        {score > 0 ? score : '-'}
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="text-right flex-shrink-0 w-20">
                                <p className="text-xs px-2 py-0.5 bg-primary-100 text-primary-700 rounded-full inline-block">
                                  {s.evaluationCount} 条评价
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {classDetailTab === 'evaluations' && (
                    <div className="space-y-3">
                      {classDetail.evaluations.length === 0 ? (
                        <div className="text-center py-16 text-gray-400">
                          <FileText size={48} className="mx-auto mb-4 opacity-30" />
                          <p>暂无评价记录</p>
                        </div>
                      ) : (
                        classDetail.evaluations.map((e) => {
                          const dimInfo = DIMENSIONS.find(d => d.key === e.dimension);
                          const student = classDetail.students.find(s => s.id === e.studentId);
                          return (
                            <div
                              key={e.id}
                              className="border border-gray-100 rounded-xl p-4 hover:border-gray-200 transition-colors"
                            >
                              <div className="flex items-start justify-between gap-4 mb-2">
                                <div className="flex items-start gap-3 min-w-0">
                                  <div
                                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                                    style={{ backgroundColor: `${dimInfo?.color}15` }}
                                  >
                                    <FileText size={18} style={{ color: dimInfo?.color }} />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span
                                        className="text-xs px-2 py-0.5 rounded font-medium"
                                        style={{
                                          backgroundColor: `${dimInfo?.color}15`,
                                          color: dimInfo?.color,
                                        }}
                                      >
                                        {dimInfo?.name}
                                      </span>
                                      <span className="font-semibold text-gray-800">{e.title}</span>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                      <span className="inline-flex items-center gap-1 mr-3">
                                        <Users size={10} />
                                        {student?.name || '未知学生'}
                                      </span>
                                      <span className="inline-flex items-center gap-1 mr-3">
                                        <UserCheck size={10} />
                                        {e.teacherName}
                                      </span>
                                      <span className="inline-flex items-center gap-1">
                                        {formatDate(e.createdAt)}
                                      </span>
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right flex-shrink-0">
                                  <p
                                    className="text-2xl font-bold"
                                    style={{ color: dimInfo?.color }}
                                  >
                                    {e.score}
                                    <span className="text-xs font-normal text-gray-400 ml-0.5">
                                      /{e.maxScore || 100}
                                    </span>
                                  </p>
                                </div>
                              </div>
                              {e.description && (
                                <p className="text-sm text-gray-600 leading-relaxed ml-13">
                                  {e.description}
                                </p>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {classDetailTab === 'achievements' && (
                    <div className="space-y-3">
                      {classDetail.achievements.length === 0 ? (
                        <div className="text-center py-16 text-gray-400">
                          <Award size={48} className="mx-auto mb-4 opacity-30" />
                          <p>暂无已通过的成长事迹</p>
                        </div>
                      ) : (
                        classDetail.achievements.map((a) => {
                          const dimInfo = a.dimension ? DIMENSIONS.find(d => d.key === a.dimension) : null;
                          const student = classDetail.students.find(s => s.id === a.studentId);
                          return (
                            <div
                              key={a.id}
                              className="border border-green-100 bg-green-50/40 rounded-xl p-4 hover:border-green-200 transition-colors"
                            >
                              <div className="flex items-start justify-between gap-4 mb-2">
                                <div className="flex items-start gap-3 min-w-0">
                                  <div
                                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                                    style={{ backgroundColor: `${dimInfo?.color || '#10B981'}15` }}
                                  >
                                    <Award size={18} style={{ color: dimInfo?.color || '#10B981' }} />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      {dimInfo && (
                                        <span
                                          className="text-xs px-2 py-0.5 rounded font-medium"
                                          style={{
                                            backgroundColor: `${dimInfo.color}15`,
                                            color: dimInfo.color,
                                          }}
                                        >
                                          {dimInfo.name}
                                        </span>
                                      )}
                                      <span className="font-semibold text-gray-800">{a.title}</span>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                      <span className="inline-flex items-center gap-1 mr-3">
                                        <Users size={10} />
                                        {student?.name || '未知学生'}
                                      </span>
                                      <span className="inline-flex items-center gap-1 mr-3">
                                        <UserCheck size={10} />
                                        {a.reviewerName || '已审核'}
                                      </span>
                                      <span className="inline-flex items-center gap-1">
                                        {formatDate(a.createdAt)}
                                      </span>
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right flex-shrink-0">
                                  {a.scoreBonus && a.scoreBonus > 0 && (
                                    <p className="text-xl font-bold text-green-600 flex items-center gap-1">
                                      +{a.scoreBonus}
                                      <span className="text-xs font-normal text-gray-400">分</span>
                                    </p>
                                  )}
                                </div>
                              </div>
                              {a.description && (
                                <p className="text-sm text-gray-600 leading-relaxed ml-13">
                                  {a.description}
                                </p>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
