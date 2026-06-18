import { useState, useEffect, useCallback, useMemo } from 'react';
import { User, Calendar, Award, MessageSquare, ChevronRight, FileText, ChevronDown, RefreshCw, AlertCircle, MessageCircle, CheckCircle, HelpCircle, Send } from 'lucide-react';
import { RadarChart } from '../../components/charts/RadarChart';
import { useAuthStore } from '../../store/useAuthStore';
import { useLiveDataStore, mergeEvaluations, mergeAchievements } from '../../store/useLiveDataStore';
import { studentsApi, reportsApi, reviewFeedbackApi } from '../../services/api';
import { DIMENSIONS, type Student, type ComprehensiveReport, type Evaluation, type Achievement, type ReviewFeedback } from '../../../shared/types';

interface ChildWithReport {
  student: Student;
  report: ComprehensiveReport;
}

const CHILD_SELECT_STORAGE_KEY = 'parent_selected_child_id';

export function ParentDashboard() {
  const { user } = useAuthStore();
  const { getStudentEvaluations, getStudentAchievements, lastUpdatedAt } = useLiveDataStore();
  const [children, setChildren] = useState<ChildWithReport[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showChildSelector, setShowChildSelector] = useState(false);
  const [feedbMap, setFeedbMap] = useState<Map<string, ReviewFeedback>>(new Map());
  const [activeFeedback, setActiveFeedback] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CHILD_SELECT_STORAGE_KEY);
      if (saved) {
        setSelectedChildId(saved);
      }
    } catch (e) {
      console.warn('读取选中孩子失败', e);
    }
  }, []);

  useEffect(() => {
    if (selectedChildId) {
      try {
        localStorage.setItem(CHILD_SELECT_STORAGE_KEY, selectedChildId);
      } catch (e) {
        console.warn('保存选中孩子失败', e);
      }
    }
  }, [selectedChildId]);

  const loadChildrenData = useCallback(async () => {
    if (!user || !user.studentIds || user.studentIds.length === 0) {
      setLoading(false);
      setLoadError('该账号暂未绑定任何学生');
      return;
    }

    setLoading(true);
    setLoadError(null);

    try {
      const loaded: ChildWithReport[] = [];

      for (const studentId of user.studentIds) {
        try {
          const [studentData, reportData] = await Promise.all([
            studentsApi.getStudent(studentId),
            reportsApi.getStudentReport(studentId),
          ]);
          if (studentData && reportData) {
            loaded.push({ student: studentData, report: reportData });
          }
        } catch (e) {
          console.warn(`加载学生 ${studentId} 数据失败:`, e);
        }
      }

      if (loaded.length === 0) {
        setLoadError('无法加载绑定学生的数据，请稍后重试');
      } else {
        setChildren(loaded);
        let initialId = selectedChildId;
        if (!initialId || !loaded.find(c => c.student.id === initialId)) {
          try {
            const saved = localStorage.getItem(CHILD_SELECT_STORAGE_KEY);
            if (saved && loaded.find(c => c.student.id === saved)) {
              initialId = saved;
            } else {
              initialId = loaded[0].student.id;
            }
          } catch {
            initialId = loaded[0].student.id;
          }
          setSelectedChildId(initialId);
        }
      }
    } catch (err) {
      console.error('加载失败', err);
      setLoadError(err?.message || '加载数据失败，请点击重试');
    } finally {
      setLoading(false);
    }
  }, [user, selectedChildId]);

  useEffect(() => {
    if (user) {
      loadChildrenData();
    }
  }, [user]);

  const selectedChild = children.find(c => c.student.id === selectedChildId);
  const child = selectedChild?.student || null;
  const report = selectedChild?.report || null;

  const liveEvalsForChild = useMemo(
    () => (selectedChildId ? getStudentEvaluations(selectedChildId) : []),
    [selectedChildId, lastUpdatedAt, getStudentEvaluations]
  );
  const liveAchForChild = useMemo(
    () => (selectedChildId ? getStudentAchievements(selectedChildId) : []),
    [selectedChildId, lastUpdatedAt, getStudentAchievements]
  );
  const hasNewLiveData = liveEvalsForChild.length > 0 || liveAchForChild.length > 0;

  const mergedEvaluations: Evaluation[] = useMemo(() => {
    if (!report) return liveEvalsForChild;
    return mergeEvaluations(report.evaluations, liveEvalsForChild);
  }, [report, liveEvalsForChild]);

  const mergedAchievements: Achievement[] = useMemo(() => {
    if (!report) return liveAchForChild.filter(a => a.status === 'approved');
    return mergeAchievements(report.achievements, liveAchForChild);
  }, [report, liveAchForChild]);

  const handleChildSelect = (id: string) => {
    setSelectedChildId(id);
    setShowChildSelector(false);
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    } catch {
      return dateStr;
    }
  };

  const getLevelColor = (level: string) => {
    if (level === '优秀') return 'text-emerald-600 bg-emerald-50';
    if (level === '良好') return 'text-blue-600 bg-blue-50';
    if (level === '中等') return 'text-amber-600 bg-amber-50';
    if (level === '及格') return 'text-orange-600 bg-orange-50';
    return 'text-red-600 bg-red-50';
  };

  const loadFeedback = useCallback(async (evals: Evaluation[], achs: Achievement[]) => {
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
  }, []);

  const handleSubmitFeedback = useCallback(async (
    targetType: 'evaluation' | 'achievement',
    targetId: string,
    studentId: string,
    status: 'unchecked' | 'checked' | 'question',
    comment?: string
  ) => {
    if (!user) return;
    try {
      const fb = await reviewFeedbackApi.submit({
        targetType,
        targetId,
        studentId,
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
  }, [user]);

  useEffect(() => {
    if (selectedChildId) {
      loadFeedback(mergedEvaluations, mergedAchievements);
    }
  }, [selectedChildId, mergedEvaluations.length, mergedAchievements.length, loadFeedback]);

  const renderFeedbackSection = (
    targetType: 'evaluation' | 'achievement',
    targetId: string,
    studentId: string
  ) => {
    const key = `${targetType}:${targetId}`;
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
      <div className="mt-3 pt-3 border-t border-gray-100">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {statusBadge}
            {fb?.comment && (
              <span className="text-xs text-gray-500 max-w-[200px] truncate">
                留言：{fb.comment}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleSubmitFeedback(targetType, targetId, studentId, 'unchecked')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                fb?.status === 'unchecked'
                  ? 'bg-gray-200 text-gray-700'
                  : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
              }`}
            >
              <MessageCircle size={11} />
              未核对
            </button>
            <button
              onClick={() => handleSubmitFeedback(targetType, targetId, studentId, 'checked')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                fb?.status === 'checked'
                  ? 'bg-green-500 text-white'
                  : 'bg-green-50 text-green-600 hover:bg-green-100'
              }`}
            >
              <CheckCircle size={11} />
              已核对
            </button>
            <button
              onClick={() => {
                if (fb?.status !== 'question') {
                  setActiveFeedback(key);
                  setCommentText(fb?.comment || '');
                } else {
                  handleSubmitFeedback(targetType, targetId, studentId, 'question', fb.comment);
                }
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                fb?.status === 'question'
                  ? 'bg-orange-500 text-white'
                  : 'bg-orange-50 text-orange-600 hover:bg-orange-100'
              }`}
            >
              <HelpCircle size={11} />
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
                  handleSubmitFeedback(targetType, targetId, studentId, 'question', commentText)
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
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <div className="h-8 w-48 bg-gray-200 rounded-lg animate-pulse mb-2"></div>
          <div className="h-5 w-64 bg-gray-200 rounded animate-pulse"></div>
        </div>
        <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-white/20 animate-pulse"></div>
            <div className="flex-1 space-y-3">
              <div className="h-7 w-32 bg-white/20 rounded animate-pulse"></div>
              <div className="h-5 w-40 bg-white/15 rounded animate-pulse"></div>
              <div className="h-4 w-32 bg-white/15 rounded animate-pulse"></div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-white rounded-2xl shadow-sm p-5">
              <div className="h-5 w-12 bg-gray-200 rounded animate-pulse mb-3"></div>
              <div className="h-8 w-16 bg-gray-200 rounded animate-pulse"></div>
            </div>
          ))}
        </div>
        <div className="text-center text-gray-400 pt-4">
          <RefreshCw size={20} className="animate-spin inline mr-2" />
          正在加载孩子信息...
        </div>
      </div>
    );
  }

  if (loadError && children.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="bg-red-50 rounded-full p-6 mb-6">
          <AlertCircle size={48} className="text-red-500" />
        </div>
        <h3 className="text-xl font-semibold text-gray-800 mb-2">加载失败</h3>
        <p className="text-gray-500 mb-6 max-w-md text-center">{loadError}</p>
        <button
          onClick={loadChildrenData}
          className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-medium transition-colors flex items-center gap-2"
        >
          <RefreshCw size={18} />
          重新加载
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-800">家长中心</h1>
            {hasNewLiveData && (
              <span className="px-2.5 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                已同步最新评价
              </span>
            )}
          </div>
          <p className="text-gray-500 mt-1">欢迎，{user?.name}家长 · 共绑定 {children.length} 个孩子</p>
        </div>
        {children.length > 1 && (
          <div className="relative">
            <button
              onClick={() => setShowChildSelector(!showChildSelector)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white rounded-xl border border-gray-200 shadow-sm hover:border-primary-300 transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 text-sm font-bold">
                {selectedChild?.student.name.charAt(0)}
              </div>
              <span className="font-medium text-gray-700">{selectedChild?.student.name}</span>
              <ChevronDown size={16} className={`text-gray-400 transition-transform ${showChildSelector ? 'rotate-180' : ''}`} />
            </button>
            {showChildSelector && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl border border-gray-200 shadow-lg z-50 overflow-hidden">
                {children.map(({ student }) => (
                  <button
                    key={student.id}
                    onClick={() => handleChildSelect(student.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors ${
                      student.id === selectedChildId ? 'bg-primary-50' : ''
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${
                      student.id === selectedChildId ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {student.name.charAt(0)}
                    </div>
                    <div className="text-left flex-1">
                      <p className="font-medium text-gray-800">{student.name}</p>
                      <p className="text-xs text-gray-500">{student.className}</p>
                    </div>
                    {student.id === selectedChildId && (
                      <div className="w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {child && report && (
        <>
          <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-2xl p-6 text-white">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
                <User size={32} />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold">{child.name}</h2>
                <p className="text-white/80 mt-1">
                  {child.grade}年级 · {child.className}
                </p>
                <p className="text-white/70 text-sm">学号：{child.studentNo}</p>
              </div>
              <div className="text-right">
                <p className="text-white/70 text-sm">综合评分</p>
                <p className="text-4xl font-bold">{report.totalScore}</p>
                <span className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-medium ${
                  getLevelColor(report.overallLevel)
                }`}>
                  {report.overallLevel}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {report.dimensions.map((dim, index) => {
              const dimInfo = DIMENSIONS.find(d => d.key === dim.dimension);
              return (
                <div key={index} className="bg-white rounded-2xl shadow-sm p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${dimInfo?.color}15` }}
                      >
                        <span style={{ color: dimInfo?.color }}>
                          <i className={dimInfo?.icon}></i>
                        </span>
                      </div>
                      <span className="text-gray-600 font-medium">{dimInfo?.name}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      getLevelColor(dim.level)
                    }`}>
                      {dim.level}
                    </span>
                  </div>
                  <div className="flex items-end justify-between">
                    <span
                      className="text-3xl font-bold"
                      style={{ color: dimInfo?.color }}
                    >
                      {dim.score}
                    </span>
                    <div className="text-right text-xs text-gray-400">
                      <p>
                        {(dim.evaluationCount || 0) +
                          liveEvalsForChild.filter((e) => e.dimension === dim.dimension).length}{' '}
                        条评价
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${dim.score}%`,
                        backgroundColor: dimInfo?.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">综合素质画像</h3>
                <span className="text-xs px-2 py-1 bg-primary-100 text-primary-700 rounded-full">
                  {report.semester}
                </span>
              </div>
              <div className="flex justify-center">
                <RadarChart
                  data={report.dimensions.map((d) => ({
                    dimension: d.dimension,
                    score: d.score,
                  }))}
                  size={280}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">快速操作</h3>
              <div className="space-y-3">
                {[
                  { icon: <FileText size={20} />, label: '查看综合素质报告', desc: '下载完整PDF报告', color: 'text-primary-500', bg: 'bg-primary-50' },
                  { icon: <Award size={20} />, label: `成长事迹 (${mergedAchievements.length})`, desc: '查看获奖和证书', color: 'text-amber-500', bg: 'bg-amber-50' },
                  { icon: <MessageSquare size={20} />, label: '与班主任沟通', desc: '发送消息给老师', color: 'text-green-500', bg: 'bg-green-50' },
                  { icon: <Calendar size={20} />, label: `评价记录 (${mergedEvaluations.length})`, desc: '查看下方详情', color: 'text-purple-500', bg: 'bg-purple-50' },
                ].map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 p-4 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors group"
                  >
                    <div className={`${item.bg} ${item.color} w-11 h-11 rounded-xl flex items-center justify-center`}>
                      {item.icon}
                    </div>
                    <div className="flex-1">
                      <span className="font-medium text-gray-700 block">{item.label}</span>
                      <span className="text-xs text-gray-400">{item.desc}</span>
                    </div>
                    <ChevronRight size={18} className="text-gray-400 group-hover:text-gray-600" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">教师评语</h3>
              <span className="text-xs text-gray-400">
                报告生成于 {formatDate(report.generatedAt)}
              </span>
            </div>
            <div className="bg-amber-50 rounded-xl p-5 border border-amber-100">
              <p className="text-gray-700 leading-relaxed text-[15px]">{report.teacherComment || '暂无评语，请等待班主任老师填写'}</p>
              <div className="flex items-center justify-end mt-4 pt-3 border-t border-amber-200">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-amber-200 flex items-center justify-center text-amber-700 text-xs font-bold">
                    班
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">班主任</p>
                    <p className="text-xs text-gray-500">{child.className}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">评价记录</h3>
              <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">
                共 {mergedEvaluations.length} 条
              </span>
            </div>
            {mergedEvaluations.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <FileText size={48} className="mx-auto mb-4 opacity-30" />
                <p>暂无评价记录</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[480px] overflow-y-auto pr-2">
                {mergedEvaluations.map((evalItem: Evaluation) => {
                  const dimInfo = DIMENSIONS.find(d => d.key === evalItem.dimension);
                  const isLive = liveEvalsForChild.some(e => e.id === evalItem.id);
                  return (
                    <div
                      key={evalItem.id}
                      className={`border rounded-xl p-4 hover:border-gray-200 transition-colors ${
                        isLive ? 'bg-green-50 border-green-200 shadow-sm' : 'border-gray-100'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center"
                            style={{ backgroundColor: `${dimInfo?.color}15` }}
                          >
                            <span style={{ color: dimInfo?.color, fontSize: 16 }}>
                              <i className={dimInfo?.icon}></i>
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className="px-2 py-0.5 rounded text-xs font-medium"
                                style={{
                                  backgroundColor: `${dimInfo?.color}15`,
                                  color: dimInfo?.color,
                                }}
                              >
                                {dimInfo?.name}
                              </span>
                              <span className="text-sm font-semibold text-gray-800">{evalItem.title}</span>
                              {isLive && (
                                <span className="text-[10px] px-1.5 py-0.5 bg-green-500 text-white rounded-full">
                                  新提交
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {evalItem.teacherName} · {formatDate(evalItem.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <span
                            className="text-2xl font-bold"
                            style={{ color: dimInfo?.color }}
                          >
                            {evalItem.score}
                          </span>
                          <span className="text-xs text-gray-400">/{evalItem.maxScore || 100}</span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 leading-relaxed ml-12">
                        {evalItem.description}
                      </p>
                      {renderFeedbackSection('evaluation', evalItem.id, selectedChildId)}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {mergedAchievements.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">已通过成长事迹</h3>
                <span className="text-xs px-2 py-1 bg-amber-100 text-amber-700 rounded-full">
                  共 {mergedAchievements.length} 项
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mergedAchievements.map((a) => {
                  const dimInfo = DIMENSIONS.find(d => d.key === a.dimension);
                  const isLive = liveAchForChild.some(x => x.id === a.id);
                  return (
                    <div
                      key={a.id}
                      className={`border rounded-xl p-4 transition-all ${
                        isLive
                          ? 'bg-green-50 border-green-200 shadow-sm'
                          : 'border-amber-100 bg-amber-50/30'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <Award size={16} className="text-amber-500 flex-shrink-0" />
                          <span className="font-medium text-gray-800 text-sm truncate">{a.title}</span>
                          {isLive && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-green-500 text-white rounded-full flex-shrink-0">
                              新
                            </span>
                          )}
                        </div>
                        <span
                          className="text-xs px-1.5 py-0.5 rounded ml-2 flex-shrink-0"
                          style={{
                            backgroundColor: `${dimInfo?.color || '#F59E0B'}15`,
                            color: dimInfo?.color || '#F59E0B',
                          }}
                        >
                          +{a.scoreBonus || 0}分
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed ml-6">
                        {a.description}
                      </p>
                      {renderFeedbackSection('achievement', a.id, selectedChildId)}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ParentDashboard;
