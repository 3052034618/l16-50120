import { useState, useEffect } from 'react';
import { Plus, Clock, CheckCircle, XCircle, Award, Trophy, Users, Star, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { achievementsApi } from '../../services/api';
import { ACHIEVEMENT_TYPES, DIMENSIONS, type Achievement, type EvaluationDimension } from '../../../shared/types';

export function StudentAchievements() {
  const { user } = useAuthStore();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [newAchievement, setNewAchievement] = useState({
    type: 'award' as const,
    title: '',
    description: '',
    dimension: 'moral' as EvaluationDimension,
    scoreBonus: 0,
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    loadAchievements();
  }, [user]);

  const loadAchievements = async () => {
    if (!user) return;
    try {
      const data = await achievementsApi.getStudentAchievements(user.id);
      setAchievements(data);
    } catch (err) {
      console.error('加载失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSubmitting(true);
    try {
      await achievementsApi.createAchievement({
        studentId: user.id,
        studentName: user.name,
        ...newAchievement,
      });
      setSuccessMsg('事迹提交成功，等待老师审核');
      setTimeout(() => {
        setShowModal(false);
        setSuccessMsg('');
        setNewAchievement({
          type: 'award',
          title: '',
          description: '',
          dimension: 'moral',
          scoreBonus: 0,
        });
        loadAchievements();
      }, 1500);
    } catch (err: any) {
      console.error('提交失败', err);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredAchievements =
    filter === 'all'
      ? achievements
      : achievements.filter((a) => a.status === filter);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'award':
        return <Award size={20} />;
      case 'competition':
        return <Trophy size={20} />;
      case 'volunteer':
        return <Users size={20} />;
      default:
        return <Star size={20} />;
    }
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'approved':
        return { label: '已通过', icon: <CheckCircle size={14} />, color: 'text-green-600 bg-green-50' };
      case 'rejected':
        return { label: '已驳回', icon: <XCircle size={14} />, color: 'text-red-600 bg-red-50' };
      default:
        return { label: '待审核', icon: <Clock size={14} />, color: 'text-amber-600 bg-amber-50' };
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96 animate-pulse text-gray-500">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">成长事迹</h1>
          <p className="text-gray-500 mt-1">记录你的每一次进步和荣誉</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors shadow-sm hover:shadow-md"
        >
          <Plus size={20} />
          上传事迹
        </button>
      </div>

      <div className="flex gap-2">
        {[
          { key: 'all', label: '全部' },
          { key: 'pending', label: '待审核' },
          { key: 'approved', label: '已通过' },
          { key: 'rejected', label: '已驳回' },
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => setFilter(item.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === item.key
                ? 'bg-primary-100 text-primary-700'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredAchievements.map((achievement) => {
          const statusInfo = getStatusInfo(achievement.status);
          const typeInfo = ACHIEVEMENT_TYPES[achievement.type];
          const dimInfo = achievement.dimension
            ? DIMENSIONS.find((d) => d.key === achievement.dimension)
            : null;

          return (
            <div
              key={achievement.id}
              className="bg-white rounded-2xl shadow-sm p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${dimInfo?.color || '#9ca3af'}15` }}
                >
                  <span style={{ color: dimInfo?.color || '#9ca3af' }}>
                    {getTypeIcon(achievement.type)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-gray-800 truncate">{achievement.title}</h3>
                    <span
                      className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full flex-shrink-0 ${statusInfo.color}`}
                    >
                      {statusInfo.icon}
                      {statusInfo.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-500">
                    <span>{typeInfo.label}</span>
                    {dimInfo && (
                      <>
                        <span>·</span>
                        <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: `${dimInfo.color}15`, color: dimInfo.color }}>
                          {dimInfo.name}
                        </span>
                      </>
                    )}
                    {achievement.scoreBonus && (
                      <>
                        <span>·</span>
                        <span className="text-green-600">+{achievement.scoreBonus}分</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-2 line-clamp-2">{achievement.description}</p>
                  <div className="flex items-center justify-between mt-3 text-xs text-gray-400">
                    <span>
                      {new Date(achievement.createdAt).toLocaleDateString('zh-CN')}
                    </span>
                    {achievement.reviewerName && (
                      <span>审核人：{achievement.reviewerName}</span>
                    )}
                  </div>
                  {achievement.reviewRemark && achievement.status === 'rejected' && (
                    <div className="mt-2 p-2 bg-red-50 rounded-lg text-xs text-red-600">
                      审核意见：{achievement.reviewRemark}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredAchievements.length === 0 && (
        <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
          <Award className="mx-auto text-gray-300 mb-4" size={48} />
          <p className="text-gray-500">暂无成长事迹记录</p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-4 text-primary-600 hover:text-primary-700 font-medium"
          >
            上传第一条事迹
          </button>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md animate-scale-in">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-800">上传成长事迹</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            {successMsg ? (
              <div className="p-8 text-center">
                <CheckCircle className="mx-auto text-green-500 mb-3" size={48} />
                <p className="text-gray-800 font-medium">{successMsg}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    事迹类型
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {Object.entries(ACHIEVEMENT_TYPES).map(([key, value]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setNewAchievement({ ...newAchievement, type: key as any })}
                        className={`p-3 rounded-lg border-2 text-center transition-all ${
                          newAchievement.type === key
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="text-lg mb-1">{getTypeIcon(key)}</div>
                        <span className="text-xs">{value.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    关联维度
                  </label>
                  <select
                    value={newAchievement.dimension}
                    onChange={(e) =>
                      setNewAchievement({ ...newAchievement, dimension: e.target.value as EvaluationDimension })
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  >
                    {DIMENSIONS.map((dim) => (
                      <option key={dim.key} value={dim.key}>
                        {dim.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    事迹标题
                  </label>
                  <input
                    type="text"
                    value={newAchievement.title}
                    onChange={(e) => setNewAchievement({ ...newAchievement, title: e.target.value })}
                    placeholder="请输入事迹标题"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    详细描述
                  </label>
                  <textarea
                    value={newAchievement.description}
                    onChange={(e) =>
                      setNewAchievement({ ...newAchievement, description: e.target.value })
                    }
                    placeholder="请详细描述事迹内容"
                    rows={4}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    期望加分（可选）
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={newAchievement.scoreBonus}
                    onChange={(e) =>
                      setNewAchievement({ ...newAchievement, scoreBonus: Number(e.target.value) })
                    }
                    placeholder="0"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  />
                  <p className="text-xs text-gray-400 mt-1">最终加分以老师审核为准</p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2.5 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
                  >
                    {submitting ? '提交中...' : '提交'}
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

export default StudentAchievements;
