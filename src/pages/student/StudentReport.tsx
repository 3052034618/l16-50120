import { useState, useEffect, useMemo } from 'react';
import { Download, Calendar, User, Clock, FileText, Award, List, BarChart as TimelineBar, ChevronRight, MessageCircle, CheckCircle, HelpCircle, Send } from 'lucide-react';
import { RadarChart } from '../../components/charts/RadarChart';
import { useAuthStore } from '../../store/useAuthStore';
import { useLiveDataStore, mergeEvaluations, mergeAchievements } from '../../store/useLiveDataStore';
import { reportsApi, reviewFeedbackApi } from '../../services/api';
import { DIMENSIONS, type ComprehensiveReport, type Evaluation, type Achievement, type EvaluationDimension, type ReviewFeedback } from '../../../shared/types';

type ViewMode = 'summary' | 'timeline';

interface TimelineItem {
  id: string;
  type: 'evaluation' | 'achievement';
  date: string;
  timestamp: number;
  dimension?: EvaluationDimension;
  dimensionName?: string;
  dimensionColor?: string;
  title: string;
  description?: string;
  score?: number;
  maxScore?: number;
  scoreBonus?: number;
  teacherName?: string;
  reviewerName?: string;
}

export function StudentReport() {
  const { user } = useAuthStore();
  const { getStudentEvaluations, getStudentAchievements, lastUpdatedAt } = useLiveDataStore();
  const [report, setReport] = useState<ComprehensiveReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('summary');
  const [feedbMap, setFeedbMap] = useState<Map<string, ReviewFeedback>>(new Map());
  const [activeFeedback, setActiveFeedback] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  const loadFeedback = async (evals: Evaluation[], achs: Achievement[]) => {
    if (!user) return;
    try {
      const targets: { type: 'evaluation' | 'achievement'; id: string }[] = [
        ...evals.map(e => ({ type: 'evaluation' as const, id: e.id })),
        ...achs.map(a => ({ type: 'achievement' as const, id: a.id })),
      ];
      if (targets.length === 0) {
        setFeedbMap(new Map());
        return;
      }
      const list = await reviewFeedbackApi.getBulk(targets);
      const map = new Map<string, ReviewFeedback>();
      list.forEach(f => {
        map.set(`${f.targetType}:${f.targetId}`, f);
      });
      setFeedbMap(map);
    } catch (err) {
      console.error('加载反馈数据失败', err);
    }
  };

  const loadReport = async () => {
    if (!user) return;
    try {
      const data = await reportsApi.getStudentReport(user.id);
      setReport(data);
    } catch (err) {
      console.error('加载报告失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async (
    targetType: 'evaluation' | 'achievement',
    targetId: string,
    status: 'unchecked' | 'checked' | 'question',
    comment?: string
  ) => {
    if (!user) return;
    try {
      const fb = await reviewFeedbackApi.submit({
        targetType,
        targetId,
        studentId: user.id,
        parentId: user.id,
        parentName: user.name,
        status,
        comment,
      });
      setFeedbMap(prev => {
        const next = new Map(prev);
        next.set(`${fb.targetType}:${fb.targetId}`, fb);
        return next;
      });
      setActiveFeedback(null);
      setCommentText('');
    } catch (err) {
      console.error('提交反馈失败', err);
    }
  };

  useEffect(() => {
    if (!user) return;
    loadReport();
  }, [user]);

  const liveEvals = useMemo(
    () => (user ? getStudentEvaluations(user.id) : []),
    [user, lastUpdatedAt, getStudentEvaluations]
  );
  const liveAch = useMemo(
    () => (user ? getStudentAchievements(user.id) : []),
    [user, lastUpdatedAt, getStudentAchievements]
  );

  const mergedEvaluations: Evaluation[] = useMemo(() => {
    if (!report) return liveEvals;
    return mergeEvaluations(report.evaluations, liveEvals);
  }, [report, liveEvals]);

  const mergedAchievements: Achievement[] = useMemo(() => {
    if (!report) return liveAch.filter(a => a.status === 'approved');
    return mergeAchievements(report.achievements, liveAch);
  }, [report, liveAch]);

  useEffect(() => {
    loadFeedback(mergedEvaluations, mergedAchievements);
  }, [mergedEvaluations.length, mergedAchievements.length]);

  const hasNewData = liveEvals.length > 0 || liveAch.length > 0;

  const timelineData: TimelineItem[] = useMemo(() => {
    const items: TimelineItem[] = [];

    mergedEvaluations.forEach((e) => {
      const dimInfo = DIMENSIONS.find(d => d.key === e.dimension);
      items.push({
        id: `eval-${e.id}`,
        type: 'evaluation',
        date: e.createdAt,
        timestamp: new Date(e.createdAt).getTime(),
        dimension: e.dimension,
        dimensionName: dimInfo?.name,
        dimensionColor: dimInfo?.color,
        title: e.title,
        description: e.description,
        score: e.score,
        maxScore: e.maxScore,
        teacherName: e.teacherName,
      });
    });

    mergedAchievements.forEach((a) => {
      const dimInfo = a.dimension ? DIMENSIONS.find(d => d.key === a.dimension) : null;
      items.push({
        id: `ach-${a.id}`,
        type: 'achievement',
        date: a.createdAt,
        timestamp: new Date(a.createdAt).getTime(),
        dimension: a.dimension,
        dimensionName: dimInfo?.name || '综合',
        dimensionColor: dimInfo?.color || '#10B981',
        title: a.title,
        description: a.description,
        scoreBonus: a.scoreBonus,
        reviewerName: a.reviewerName,
      });
    });

    return items.sort((a, b) => b.timestamp - a.timestamp);
  }, [mergedEvaluations, mergedAchievements]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-gray-200 rounded animate-pulse" />
        <div className="bg-white rounded-2xl overflow-hidden">
          <div className="h-40 bg-gradient-to-r from-primary-400 to-primary-600 animate-pulse" />
          <div className="p-8 space-y-6">
            <div className="grid grid-cols-2 gap-8">
              <div className="h-72 bg-gray-100 rounded-xl animate-pulse" />
              <div className="space-y-4">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!report) {
    return <div className="text-center py-20 text-gray-500">暂无报告数据</div>;
  }

  const formatDate = (d: string) => {
    try {
      const dt = new Date(d);
      return `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日`;
    } catch {
      return d;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-800">综合素质报告</h1>
            {hasNewData && (
              <span className="px-2.5 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                已同步最新评价
              </span>
            )}
          </div>
          <p className="text-gray-500 mt-1 flex items-center gap-2">
            <Calendar size={16} />
            {report.semester}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 rounded-xl p-1">
            <button
              onClick={() => setViewMode('summary')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                viewMode === 'summary'
                  ? 'bg-white shadow-sm text-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <List size={15} />
              报告视图
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                viewMode === 'timeline'
                  ? 'bg-white shadow-sm text-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <TimelineBar size={15} />
              时间线明细
            </button>
          </div>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors">
            <Download size={18} />
            下载报告
          </button>
        </div>
      </div>

      {viewMode === 'summary' ? (
        <>
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-primary-500 to-primary-600 p-8 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {user?.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-16 h-16 rounded-full border-2 border-white/30" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
                      <User size={32} />
                    </div>
                  )}
                  <div>
                    <h2 className="text-2xl font-bold">{report.studentName}</h2>
                    <p className="text-white/80 mt-1">{report.className}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white/70 text-sm">综合得分</p>
                  <p className="text-4xl font-bold">{report.totalScore}</p>
                  <p className="text-white/80 mt-1">综合等级：{report.overallLevel}</p>
                </div>
              </div>
            </div>

            <div className="p-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">综合素质画像</h3>
                  <RadarChart
                    data={report.dimensions.map((d) => ({
                      dimension: d.dimension,
                      score: d.score,
                    }))}
                    size={350}
                  />
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">各维度详情</h3>
                  {report.dimensions.map((dim) => {
                    const dimInfo = DIMENSIONS.find((d) => d.key === dim.dimension);
                    const liveCount = liveEvals.filter(e => e.dimension === dim.dimension).length;
                    return (
                      <div key={dim.dimension} className="bg-gray-50 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: dimInfo?.color }}
                            />
                            <span className="font-medium text-gray-700">{dimInfo?.name}</span>
                            {liveCount > 0 && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-green-100 text-green-700 rounded">
                                +{liveCount}新
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-2xl font-bold" style={{ color: dimInfo?.color }}>
                              {dim.score}
                              <span className="text-sm font-normal text-gray-400">/100</span>
                            </span>
                            <span
                              className="text-xs px-2 py-1 rounded-full"
                              style={{
                                backgroundColor: `${dimInfo?.color}15`,
                                color: dimInfo?.color,
                              }}
                            >
                              {dim.level}
                            </span>
                          </div>
                        </div>
                        <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${dim.score}%`,
                              backgroundColor: dimInfo?.color,
                            }}
                          />
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          共 {dim.evaluationCount + liveCount} 条评价记录
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">教师评语</h3>
            <div className="bg-amber-50 rounded-xl p-5 border border-amber-100">
              <p className="text-gray-700 leading-relaxed">{report.teacherComment}</p>
              <p className="text-right text-sm text-gray-500 mt-3">—— 班主任</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">评价记录明细</h3>
              <span className="text-xs text-gray-400">共 {mergedEvaluations.length} 条</span>
            </div>
            {mergedEvaluations.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <FileText size={48} className="mx-auto mb-4 opacity-30" />
                <p>暂无评价记录</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                {mergedEvaluations.map((evaluation) => {
                  const dimInfo = DIMENSIONS.find((d) => d.key === evaluation.dimension);
                  const isLive = liveEvals.some(e => e.id === evaluation.id);
                  return (
                    <div
                      key={evaluation.id}
                      className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
                        isLive ? 'bg-green-50 border border-green-200' : 'bg-gray-50'
                      }`}
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: `${dimInfo?.color}20` }}
                      >
                        <FileText size={20} style={{ color: dimInfo?.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="text-xs px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: `${dimInfo?.color}15`,
                              color: dimInfo?.color,
                            }}
                          >
                            {dimInfo?.name}
                          </span>
                          <h4 className="font-medium text-gray-800">{evaluation.title}</h4>
                          {isLive && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-green-500 text-white rounded-full">
                              新
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 mt-1 line-clamp-1">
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
                          {formatDate(evaluation.createdAt)}
                        </p>
                        <p className="text-xs text-gray-400">{evaluation.teacherName}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {mergedAchievements.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">成长事迹（已通过）</h3>
                <span className="text-xs text-gray-400">共 {mergedAchievements.length} 项</span>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {mergedAchievements.map((achievement) => {
                  const dimInfo = achievement.dimension
                    ? DIMENSIONS.find((d) => d.key === achievement.dimension)
                    : null;
                  const isLive = liveAch.some(a => a.id === achievement.id);
                  return (
                    <div
                      key={achievement.id}
                      className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${
                        isLive
                          ? 'bg-green-50 border-green-200'
                          : 'bg-green-50/50 border-green-100'
                      }`}
                    >
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: `${dimInfo?.color || '#10B981'}20` }}
                      >
                        <Award size={18} style={{ color: dimInfo?.color || '#10B981' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium text-gray-800 truncate">{achievement.title}</h4>
                          {isLive && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-green-500 text-white rounded-full">
                              新
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {formatDate(achievement.createdAt)}
                          {achievement.reviewerName && ` · ${achievement.reviewerName}审核`}
                        </p>
                      </div>
                      {achievement.scoreBonus && (
                        <span className="text-green-600 font-bold whitespace-nowrap">
                          +{achievement.scoreBonus}分
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">成长时间线</h3>
              <p className="text-sm text-gray-500 mt-0.5">
                按时间倒序展示所有评价记录和成长事迹，方便核对
              </p>
            </div>
            <div className="flex gap-2">
              <span className="text-xs px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                评价 {mergedEvaluations.length}
              </span>
              <span className="text-xs px-2.5 py-1 bg-green-50 text-green-600 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                事迹 {mergedAchievements.length}
              </span>
            </div>
          </div>

          {timelineData.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              <TimelineBar size={48} className="mx-auto mb-4 opacity-30" />
              <p>暂无记录，等待老师的第一条评价</p>
            </div>
          ) : (
            <div className="relative pl-8 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
              {timelineData.map((item, idx) => {
                const isLive =
                  (item.type === 'evaluation' && liveEvals.some(e => e.id === item.id.replace('eval-', ''))) ||
                  (item.type === 'achievement' && liveAch.some(a => a.id === item.id.replace('ach-', '')));
                return (
                  <div key={item.id} className="relative mb-6 last:mb-0">
                    <div
                      className={`absolute -left-[22px] top-1.5 w-5 h-5 rounded-full border-4 border-white flex items-center justify-center shadow-sm ${
                        item.type === 'evaluation' ? 'bg-blue-500' : 'bg-green-500'
                      }`}
                    >
                      {item.type === 'evaluation' ? (
                        <FileText size={10} className="text-white" />
                      ) : (
                        <Award size={10} className="text-white" />
                      )}
                    </div>
                    <div
                      className={`rounded-xl border transition-all ${
                        isLive
                          ? 'bg-green-50 border-green-200 shadow-sm'
                          : 'bg-gray-50 border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className="text-xs px-2 py-0.5 rounded-full mt-0.5 flex-shrink-0"
                              style={{
                                backgroundColor: `${item.dimensionColor}15`,
                                color: item.dimensionColor,
                              }}
                            >
                              {item.dimensionName}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-semibold text-gray-800">{item.title}</h4>
                                {isLive && (
                                  <span className="text-[10px] px-1.5 py-0.5 bg-green-500 text-white rounded-full">
                                    新提交
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                                <span className="flex items-center gap-1">
                                  <Calendar size={11} />
                                  {formatDate(item.date)}
                                </span>
                                <span className="flex items-center gap-1">
                                  <User size={11} />
                                  {item.type === 'evaluation'
                                    ? `教师：${item.teacherName || '未知'}`
                                    : item.reviewerName
                                    ? `审核：${item.reviewerName}`
                                    : '学生提交'}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded ${
                                    item.type === 'evaluation'
                                      ? 'bg-blue-100 text-blue-600'
                                      : 'bg-green-100 text-green-600'
                                  }`}
                                >
                                  {item.type === 'evaluation' ? '教师评价' : '成长事迹'}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex-shrink-0">
                            {item.type === 'evaluation' && item.score !== undefined ? (
                              <div className="text-right">
                                <p
                                  className="text-2xl font-bold"
                                  style={{ color: item.dimensionColor }}
                                >
                                  {item.score}
                                  <span className="text-xs font-normal text-gray-400 ml-0.5">
                                    /{item.maxScore || 100}
                                  </span>
                                </p>
                              </div>
                            ) : (
                              item.scoreBonus !== undefined && item.scoreBonus > 0 && (
                                <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg font-semibold text-sm">
                                  +{item.scoreBonus}
                                  <ChevronRight size={14} />
                                </span>
                              )
                            )}
                          </div>
                        </div>
                        {item.description && (
                          <p className="text-sm text-gray-600 leading-relaxed mt-3 pt-3 border-t border-gray-200/50">
                            {item.description}
                          </p>
                        )}
                        {(() => {
                          const realTargetId = item.id.startsWith('eval-')
                            ? item.id.replace('eval-', '')
                            : item.id.replace('ach-', '');
                          const targetType = item.type;
                          const key = `${targetType}:${realTargetId}`;
                          const fb = feedbMap.get(key);
                          const isActive = activeFeedback === key;
                          const statusBadge = (() => {
                            if (!fb || fb.status === 'unchecked') {
                              return (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full text-xs font-medium">
                                  <MessageCircle size={10} />
                                  未核对
                                </span>
                              );
                            }
                            if (fb.status === 'checked') {
                              return (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-600 rounded-full text-xs font-medium">
                                  <CheckCircle size={10} />
                                  已核对
                                </span>
                              );
                            }
                            return (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-orange-100 text-orange-600 rounded-full text-xs font-medium">
                                <HelpCircle size={10} />
                                有疑问
                              </span>
                            );
                          })();
                          return (
                            <div className="mt-3 pt-3 border-t border-gray-200/50">
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                  {statusBadge}
                                  {fb?.comment && (
                                    <span className="text-xs text-gray-500 max-w-[240px] truncate">
                                      留言：{fb.comment}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() =>
                                      handleSubmitFeedback(targetType, realTargetId, 'unchecked')
                                    }
                                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                                      fb?.status === 'unchecked'
                                        ? 'bg-gray-200 text-gray-700'
                                        : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                                    }`}
                                  >
                                    <MessageCircle size={12} />
                                    未核对
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleSubmitFeedback(targetType, realTargetId, 'checked')
                                    }
                                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                                      fb?.status === 'checked'
                                        ? 'bg-green-500 text-white'
                                        : 'bg-green-50 text-green-600 hover:bg-green-100'
                                    }`}
                                  >
                                    <CheckCircle size={12} />
                                    已核对
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (fb?.status !== 'question') {
                                        setActiveFeedback(key);
                                        setCommentText(fb?.comment || '');
                                      } else {
                                        handleSubmitFeedback(targetType, realTargetId, 'question', fb.comment);
                                      }
                                    }}
                                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                                      fb?.status === 'question'
                                        ? 'bg-orange-500 text-white'
                                        : 'bg-orange-50 text-orange-600 hover:bg-orange-100'
                                    }`}
                                  >
                                    <HelpCircle size={12} />
                                    有疑问
                                  </button>
                                </div>
                              </div>
                              {isActive && (
                                <div className="mt-3 space-y-2">
                                  <textarea
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                    placeholder="请输入您的疑问或留言..."
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary-300"
                                    rows={3}
                                  />
                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      onClick={() => {
                                        setActiveFeedback(null);
                                        setCommentText('');
                                      }}
                                      className="px-3 py-1.5 text-xs text-gray-500 hover:text-gray-700 rounded-lg transition-colors"
                                    >
                                      取消
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleSubmitFeedback(targetType, realTargetId, 'question', commentText)
                                      }
                                      className="px-4 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-medium hover:bg-primary-700 transition-colors flex items-center gap-1"
                                    >
                                      <Send size={12} />
                                      提交留言
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default StudentReport;
