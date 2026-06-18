import { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Search, X, AlertCircle, CheckCircle, HelpCircle, MessageCircle, Filter, Users } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useLiveDataStore } from '../../store/useLiveDataStore';
import { studentsApi, evaluationsApi, reviewFeedbackApi, achievementsApi } from '../../services/api';
import { DIMENSIONS, type Student, type Evaluation, type EvaluationDimension, type ReviewFeedback, type Achievement } from '../../../shared/types';

interface StudentWithEvalCounts extends Student {
  evalCounts: Record<EvaluationDimension, number>;
}

interface FeedbackWithDetails extends ReviewFeedback {
  studentName?: string;
  targetData?: Evaluation | Achievement | null;
}

export function TeacherEvaluations() {
  const { user } = useAuthStore();
  const { addEvaluation } = useLiveDataStore();
  const [students, setStudents] = useState<StudentWithEvalCounts[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentWithEvalCounts | null>(null);
  const [formData, setFormData] = useState({
    dimension: 'moral' as EvaluationDimension,
    title: '',
    description: '',
    score: 80,
    maxScore: 100,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeTab, setActiveTab] = useState<'entries' | 'feedback'>('entries');
  const [feedbackList, setFeedbackList] = useState<FeedbackWithDetails[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackFilter, setFeedbackFilter] = useState<'all' | 'checked' | 'question'>('all');
  const [feedbackSearch, setFeedbackSearch] = useState('');

  const loadStudentsData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const classId = user.classId || 'class001';
      const studentsData = await studentsApi.getStudentsByClass(classId);

      const studentsWithCounts: StudentWithEvalCounts[] = [];
      for (const student of studentsData) {
        try {
          const evals = await evaluationsApi.getStudentEvaluations(student.id);
          const counts = DIMENSIONS.reduce((acc, dim) => {
            acc[dim.key] = evals.filter((e: Evaluation) => e.dimension === dim.key).length;
            return acc;
          }, {} as Record<EvaluationDimension, number>);
          studentsWithCounts.push({ ...student, evalCounts: counts });
        } catch {
          const zeroCounts = DIMENSIONS.reduce((acc, dim) => {
            acc[dim.key] = 0;
            return acc;
          }, {} as Record<EvaluationDimension, number>);
          studentsWithCounts.push({ ...student, evalCounts: zeroCounts });
        }
      }
      setStudents(studentsWithCounts);
    } catch (err: any) {
      console.error('加载学生列表失败', err);
      setLoadError(err?.message || '加载学生数据失败，请刷新页面重试');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadStudentsData();
  }, [loadStudentsData]);

  const loadFeedbackData = useCallback(async () => {
    if (!user) return;
    setFeedbackLoading(true);
    try {
      const classIds: string[] = [];
      if (user.classIds && user.classIds.length > 0) {
        classIds.push(...user.classIds);
      } else if (user.classId) {
        classIds.push(user.classId);
      }

      let allFeedbacks: ReviewFeedback[] = [];
      for (const classId of classIds) {
        try {
          const feedbacks = await reviewFeedbackApi.getByClass(classId);
          allFeedbacks = allFeedbacks.concat(feedbacks);
        } catch (e) {
          console.warn(`加载班级 ${classId} 反馈失败`, e);
        }
      }

      const uniqueFeedbacks = Array.from(
        new Map(allFeedbacks.map((f) => [f.id, f])).values()
      );

      const sortedFeedbacks = uniqueFeedbacks.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );

      const feedbacksWithDetails: FeedbackWithDetails[] = [];
      for (const fb of sortedFeedbacks) {
        const detail: FeedbackWithDetails = { ...fb, targetData: null };
        try {
          if (fb.targetType === 'evaluation') {
            const evals = await evaluationsApi.getStudentEvaluations(fb.studentId);
            const found = evals.find((e: Evaluation) => e.id === fb.targetId);
            detail.targetData = found || null;
          } else if (fb.targetType === 'achievement') {
            const achs = await achievementsApi.getStudentAchievements(fb.studentId);
            const found = achs.find((a: Achievement) => a.id === fb.targetId);
            detail.targetData = found || null;
          }
        } catch (e) {
          console.warn(`加载目标详情失败: ${fb.targetType}:${fb.targetId}`, e);
        }
        feedbacksWithDetails.push(detail);
      }

      const studentIdSet = new Set(feedbacksWithDetails.map((f) => f.studentId));
      const studentMap = new Map<string, string>();
      for (const sid of studentIdSet) {
        try {
          const s = await studentsApi.getStudent(sid);
          if (s) studentMap.set(sid, s.name);
        } catch {
          // ignore
        }
      }
      feedbacksWithDetails.forEach((f) => {
        f.studentName = studentMap.get(f.studentId);
      });

      setFeedbackList(feedbacksWithDetails);
    } catch (err: any) {
      console.error('加载家长反馈失败', err);
    } finally {
      setFeedbackLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === 'feedback' && feedbackList.length === 0) {
      loadFeedbackData();
    }
  }, [activeTab, loadFeedbackData, feedbackList.length]);

  const handleEvaluate = (student: StudentWithEvalCounts) => {
    setSelectedStudent(student);
    setShowModal(true);
    setSubmitError(null);
    setSuccessMsg('');
    setFormData({
      dimension: 'moral',
      title: '',
      description: '',
      score: 80,
      maxScore: 100,
    });
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedStudent(null);
    setSubmitError(null);
    setSuccessMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !user) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const newEval = await evaluationsApi.createEvaluation({
        studentId: selectedStudent.id,
        teacherId: user.id,
        teacherName: user.name,
        dimension: formData.dimension,
        title: formData.title,
        description: formData.description,
        score: formData.score,
        maxScore: formData.maxScore,
      });
      addEvaluation(selectedStudent.id, newEval);
      setSuccessMsg('评价提交成功！已同步到学生报告');
      setTimeout(() => {
        closeModal();
        loadStudentsData();
      }, 1500);
    } catch (err: any) {
      console.error('提交失败', err);
      setSubmitError(err?.message || '提交失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredStudents = students.filter(
    (s) => s.name.includes(searchQuery) || s.studentNo.includes(searchQuery)
  );

  const feedbackCounts = useMemo(() => {
    return {
      all: feedbackList.length,
      checked: feedbackList.filter((f) => f.status === 'checked').length,
      question: feedbackList.filter((f) => f.status === 'question').length,
    };
  }, [feedbackList]);

  const filteredFeedbackList = useMemo(() => {
    let list = feedbackList;
    if (feedbackFilter === 'checked') {
      list = list.filter((f) => f.status === 'checked');
    } else if (feedbackFilter === 'question') {
      list = list.filter((f) => f.status === 'question');
    }
    if (feedbackSearch.trim()) {
      const q = feedbackSearch.toLowerCase();
      list = list.filter((f) => {
        const studentName = (f.studentName || '').toLowerCase();
        const parentName = (f.parentName || '').toLowerCase();
        const comment = (f.comment || '').toLowerCase();
        return (
          studentName.includes(q) || parentName.includes(q) || comment.includes(q)
        );
      });
    }
    return list;
  }, [feedbackList, feedbackFilter, feedbackSearch]);

  const formatDateTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch {
      return dateStr;
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === 'checked') {
      return (
        <div className="w-20 h-20 rounded-2xl bg-green-50 border border-green-200 flex flex-col items-center justify-center gap-1 flex-shrink-0">
          <CheckCircle size={28} className="text-green-500" />
          <span className="text-xs font-medium text-green-600">已核对</span>
        </div>
      );
    }
    if (status === 'question') {
      return (
        <div className="w-20 h-20 rounded-2xl bg-orange-50 border border-orange-200 flex flex-col items-center justify-center gap-1 flex-shrink-0">
          <HelpCircle size={28} className="text-orange-500" />
          <span className="text-xs font-medium text-orange-600">有疑问</span>
        </div>
      );
    }
    return (
      <div className="w-20 h-20 rounded-2xl bg-gray-50 border border-gray-200 flex flex-col items-center justify-center gap-1 flex-shrink-0">
        <MessageCircle size={28} className="text-gray-400" />
        <span className="text-xs font-medium text-gray-500">未核对</span>
      </div>
    );
  };

  const getStatusLabel = (status: string) => {
    if (status === 'checked') return '已核对';
    if (status === 'question') return '有疑问';
    return '未核对';
  };

  const renderTargetInfo = (fb: FeedbackWithDetails) => {
    const target = fb.targetData;
    if (!target) {
      return (
        <div className="text-xs text-gray-400 bg-gray-50 rounded-lg px-3 py-2">
          记录ID: {fb.targetId}
        </div>
      );
    }

    if (fb.targetType === 'evaluation') {
      const evalTarget = target as Evaluation;
      const dimInfo = DIMENSIONS.find((d) => d.key === evalTarget.dimension);
      return (
        <div className="bg-gray-50 rounded-xl p-3 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <div
              className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: `${dimInfo?.color || '#6b7280'}20` }}
            >
              <span
                style={{ color: dimInfo?.color || '#6b7280' }}
                className="text-xs font-bold"
              >
                {dimInfo?.name?.charAt(0) || '?'}
              </span>
            </div>
            <span className="text-sm font-medium text-gray-800 truncate flex-1">
              {evalTarget.title}
            </span>
            <span
              className="text-sm font-bold flex-shrink-0"
              style={{ color: dimInfo?.color || '#6b7280' }}
            >
              {evalTarget.score}
              <span className="text-xs font-normal text-gray-400 ml-0.5">/{evalTarget.maxScore || 100}</span>
            </span>
          </div>
          {dimInfo && (
            <div className="flex items-center gap-1">
              <span
                className="text-xs px-1.5 py-0.5 rounded"
                style={{ backgroundColor: `${dimInfo.color}15`, color: dimInfo.color }}
              >
                {dimInfo.name}
              </span>
            </div>
          )}
        </div>
      );
    }

    const achTarget = target as Achievement;
    const dimInfo = achTarget.dimension
      ? DIMENSIONS.find((d) => d.key === achTarget.dimension)
      : null;
    return (
      <div className="bg-gray-50 rounded-xl p-3 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <div
            className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${dimInfo?.color || '#f59e0b'}20` }}
          >
            <Users size={14} style={{ color: dimInfo?.color || '#f59e0b' }} />
          </div>
          <span className="text-sm font-medium text-gray-800 truncate flex-1">
            {achTarget.title}
          </span>
          <span
            className="text-sm font-bold flex-shrink-0"
            style={{ color: dimInfo?.color || '#f59e0b' }}
          >
            +{achTarget.scoreBonus || 0}分
          </span>
        </div>
        {dimInfo && (
          <div className="flex items-center gap-1">
            <span
              className="text-xs px-1.5 py-0.5 rounded"
              style={{ backgroundColor: `${dimInfo.color}15`, color: dimInfo.color }}
            >
              {dimInfo.name}
            </span>
          </div>
        )}
      </div>
    );
  };

  if (activeTab === 'entries' && loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-gray-200 rounded animate-pulse" />
        <div className="h-12 bg-white rounded-xl shadow-sm animate-pulse" />
        <div className="bg-white rounded-2xl shadow-sm p-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 mb-4 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm p-1 flex gap-1">
        <button
          onClick={() => setActiveTab('entries')}
          className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
            activeTab === 'entries'
              ? 'bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-md'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Plus size={18} />
          评价录入
        </button>
        <button
          onClick={() => setActiveTab('feedback')}
          className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
            activeTab === 'feedback'
              ? 'bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-md'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <MessageCircle size={18} />
          家长反馈
          {feedbackCounts.all > 0 && (
            <span
              className={`inline-flex items-center justify-center text-xs font-semibold rounded-full min-w-5 h-5 px-1.5 ${
                activeTab === 'feedback'
                  ? 'bg-white/20 text-white'
                  : 'bg-primary-100 text-primary-600'
              }`}
            >
              {feedbackCounts.all}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'entries' && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">评价录入</h1>
              <p className="text-gray-500 mt-1">
                为学生记录各维度评价 · {DIMENSIONS.map((d) => d.name).join(' / ')}
              </p>
            </div>
          </div>

          {loadError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={20} />
              <div className="flex-1">
                <p className="text-red-800 font-medium">{loadError}</p>
                <button
                  onClick={loadStudentsData}
                  className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
                >
                  点击重新加载
                </button>
              </div>
            </div>
          )}

          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="搜索学生姓名或学号..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
            />
          </div>

          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="grid grid-cols-12 text-sm text-gray-500 font-medium px-6 py-3 bg-gray-50 border-b border-gray-100">
              <div className="col-span-4">学生</div>
              <div className="col-span-6 text-center">
                各维度评价数量（{DIMENSIONS.map((d) => (
                  <span key={d.key} style={{ color: d.color }} className="mx-0.5">
                    {d.name}
                  </span>
                ))}）
              </div>
              <div className="col-span-2 text-center">操作</div>
            </div>

            {filteredStudents.length === 0 ? (
              <div className="py-16 text-center text-gray-500">
                <Search className="mx-auto mb-3 text-gray-300" size={40} />
                <p>{students.length === 0 ? '暂无学生数据' : '未找到匹配的学生'}</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {filteredStudents.map((student) => (
                  <div
                    key={student.id}
                    className="grid grid-cols-12 items-center px-6 py-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="col-span-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-medium">
                        {student.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{student.name}</p>
                        <p className="text-xs text-gray-400">学号：{student.studentNo}</p>
                      </div>
                    </div>
                    <div className="col-span-6">
                      <div className="flex justify-center gap-1">
                        {DIMENSIONS.map((dim) => {
                          const count = student.evalCounts[dim.key] || 0;
                          return (
                            <div
                              key={dim.key}
                              title={`${dim.name}: ${count}条`}
                              className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-medium cursor-help transition-transform hover:scale-110"
                              style={{
                                backgroundColor: count > 0 ? `${dim.color}15` : '#f9fafb',
                                color: count > 0 ? dim.color : '#9ca3af',
                                border: count > 0 ? `1px solid ${dim.color}30` : '1px solid #f3f4f6',
                              }}
                            >
                              {count}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="col-span-2 text-center">
                      <button
                        onClick={() => handleEvaluate(student)}
                        className="px-4 py-2 bg-primary-50 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-100 transition-colors inline-flex items-center gap-1 shadow-sm"
                      >
                        <Plus size={16} />
                        评价
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'feedback' && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">家长反馈</h1>
              <p className="text-gray-500 mt-1">
                查看家长对学生评价和成长事迹的反馈意见
              </p>
            </div>
            <button
              onClick={loadFeedbackData}
              className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors flex items-center gap-2 shadow-sm"
            >
              <Filter size={16} />
              刷新
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow-sm p-4 space-y-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="搜索学生姓名、家长姓名或留言内容..."
                value={feedbackSearch}
                onChange={(e) => setFeedbackSearch(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm transition-all"
              />
            </div>

            <div className="flex gap-2 flex-wrap">
              {[
                { key: 'all', label: '全部', count: feedbackCounts.all },
                { key: 'checked', label: '已核对', count: feedbackCounts.checked },
                { key: 'question', label: '有疑问', count: feedbackCounts.question },
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => setFeedbackFilter(item.key as any)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    feedbackFilter === item.key
                      ? 'bg-primary-100 text-primary-700 shadow-sm'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {item.label}
                  <span
                    className={`inline-flex items-center justify-center text-xs font-semibold rounded-full min-w-5 h-5 px-1.5 ${
                      feedbackFilter === item.key
                        ? 'bg-primary-500 text-white'
                        : 'bg-white text-gray-500 border border-gray-200'
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {feedbackLoading ? (
            <div className="bg-white rounded-2xl shadow-sm p-12 space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex gap-4 p-4 bg-gray-50 rounded-xl animate-pulse">
                  <div className="w-20 h-20 bg-gray-200 rounded-2xl" />
                  <div className="flex-1 space-y-3">
                    <div className="h-5 w-48 bg-gray-200 rounded" />
                    <div className="h-4 w-36 bg-gray-200 rounded" />
                    <div className="h-4 w-full bg-gray-200 rounded" />
                    <div className="h-16 w-full bg-gray-200 rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredFeedbackList.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm p-16 text-center">
              <MessageCircle className="mx-auto mb-4 text-gray-200" size={56} />
              <p className="text-gray-500 font-medium">暂无家长反馈</p>
              <p className="text-gray-400 text-sm mt-1">
                {feedbackSearch || feedbackFilter !== 'all'
                  ? '尝试修改筛选条件或清空搜索'
                  : '家长查看评价后可提交反馈意见'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredFeedbackList.map((fb) => (
                <div
                  key={fb.id}
                  className="bg-white rounded-2xl shadow-sm p-5 hover:shadow-md transition-shadow"
                >
                  <div className="flex gap-5">
                    {getStatusBadge(fb.status)}
                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-lg font-bold text-gray-800">
                            {fb.studentName || '学生'}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-xs font-medium ${
                              fb.targetType === 'evaluation'
                                ? 'bg-blue-50 text-blue-600 border border-blue-100'
                                : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                            }`}
                          >
                            {fb.targetType === 'evaluation' ? '评价' : '事迹'}
                          </span>
                        </div>
                        <span className="text-xs text-gray-400 flex-shrink-0">
                          {formatDateTime(fb.updatedAt)}
                        </span>
                      </div>

                      <div className="text-sm text-gray-600 flex items-center gap-2 flex-wrap">
                        <Users size={14} className="text-gray-400 flex-shrink-0" />
                        <span>
                          家长：<span className="font-medium text-gray-700">{fb.parentName}</span>
                        </span>
                        <span className="text-gray-300">→</span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                            fb.status === 'checked'
                              ? 'bg-green-50 text-green-600'
                              : fb.status === 'question'
                              ? 'bg-orange-50 text-orange-600'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          标记为「{getStatusLabel(fb.status)}」
                        </span>
                      </div>

                      {fb.comment && (
                        <div className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                          <div className="flex items-start gap-2">
                            <MessageCircle
                              size={16}
                              className="text-gray-400 flex-shrink-0 mt-0.5"
                            />
                            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                              {fb.comment}
                            </p>
                          </div>
                        </div>
                      )}

                      {renderTargetInfo(fb)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {showModal && selectedStudent && activeTab === 'entries' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h2 className="text-lg font-semibold text-gray-800">录入评价</h2>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {successMsg ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                  <span className="text-green-600 text-3xl">✓</span>
                </div>
                <p className="text-gray-800 font-medium text-lg">{successMsg}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-medium text-lg">
                    {selectedStudent.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{selectedStudent.name}</p>
                    <p className="text-sm text-gray-500">学号：{selectedStudent.studentNo} · {selectedStudent.className}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    评价维度
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {DIMENSIONS.map((dim) => (
                      <button
                        key={dim.key}
                        type="button"
                        onClick={() => setFormData({ ...formData, dimension: dim.key as EvaluationDimension })}
                        className={`p-3 rounded-xl border-2 text-center transition-all duration-200 ${
                          formData.dimension === dim.key
                            ? 'shadow-md'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                        style={{
                          borderColor: formData.dimension === dim.key ? dim.color : undefined,
                          backgroundColor: formData.dimension === dim.key ? `${dim.color}10` : undefined,
                        }}
                      >
                        <div
                          className="w-8 h-8 rounded-lg mx-auto mb-1.5 flex items-center justify-center"
                          style={{ backgroundColor: `${dim.color}20` }}
                        >
                          <span style={{ color: dim.color }} className="text-sm font-bold">
                            {dim.name.charAt(0)}
                          </span>
                        </div>
                        <span
                          className="text-xs font-medium"
                          style={{ color: formData.dimension === dim.key ? dim.color : '#374151' }}
                        >
                          {dim.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    评价标题
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="如：课堂表现优秀"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    评价内容
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="请详细描述学生表现，可附具体事迹..."
                    rows={4}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    评分：
                    <span
                      className="font-bold ml-1"
                      style={{
                        color:
                          formData.score >= 85 ? '#059669' :
                          formData.score >= 70 ? '#2563eb' :
                          formData.score >= 60 ? '#d97706' : '#dc2626',
                      }}
                    >
                      {formData.score}
                    </span>
                    <span className="text-gray-400 ml-1">/ 100 分</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={formData.score}
                    onChange={(e) =>
                      setFormData({ ...formData, score: Number(e.target.value) })
                    }
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                  />
                  <div className="flex justify-between text-xs mt-1">
                    <span className="text-gray-400">需努力</span>
                    <span className="text-amber-500">及格</span>
                    <span className="text-blue-500">良好</span>
                    <span className="text-green-500">优秀</span>
                  </div>
                </div>

                {submitError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700 flex items-center gap-2">
                    <AlertCircle size={16} />
                    {submitError}
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={submitting}
                    className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !formData.title.trim() || !formData.description.trim()}
                    className="flex-1 py-2.5 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg font-medium hover:from-primary-600 hover:to-primary-700 transition-all disabled:opacity-50 shadow-sm"
                  >
                    {submitting ? '提交中...' : '提交评价'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default TeacherEvaluations;
