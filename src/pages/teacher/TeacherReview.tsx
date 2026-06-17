import { useState, useEffect } from 'react';
import { Award, CheckCircle, XCircle, Clock, User, Calendar, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { achievementsApi } from '../../services/api';
import { DIMENSIONS, ACHIEVEMENT_TYPES, type Achievement } from '../../../shared/types';

export function TeacherReview() {
  const { user } = useAuthStore();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [selectedAchievement, setSelectedAchievement] = useState<Achievement | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [reviewRemark, setReviewRemark] = useState('');
  const [reviewScore, setReviewScore] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadAchievements();
  }, [filter]);

  const loadAchievements = async () => {
    try {
      let data;
      if (filter === 'pending') {
        data = await achievementsApi.getPendingAchievements();
      } else {
        const allData = await achievementsApi.getAllAchievements();
        data = allData.filter((a: Achievement) => a.status === filter);
      }
      setAchievements(data);
    } catch (err) {
      console.error('加载失败', err);
    } finally {
      setLoading(false);
    }
  };

  const openReview = (achievement: Achievement) => {
    setSelectedAchievement(achievement);
    setReviewScore(achievement.scoreBonus || 0);
    setReviewRemark('');
    setShowModal(true);
  };

  const handleReview = async (status: 'approved' | 'rejected') => {
    if (!selectedAchievement || !user) return;

    setSubmitting(true);
    try {
      await achievementsApi.reviewAchievement(selectedAchievement.id, {
        status,
        reviewRemark,
        scoreBonus: status === 'approved' ? reviewScore : 0,
        reviewerId: user.id,
        reviewerName: user.name,
      });
      setShowModal(false);
      setSelectedAchievement(null);
      loadAchievements();
    } catch (err) {
      console.error('审核失败', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96 animate-pulse text-gray-500">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">事迹审核</h1>
          <p className="text-gray-500 mt-1">审核学生上传的成长事迹</p>
        </div>
      </div>

      <div className="flex gap-2">
        {[
          { key: 'pending', label: '待审核', icon: <Clock size={16} /> },
          { key: 'approved', label: '已通过', icon: <CheckCircle size={16} /> },
          { key: 'rejected', label: '已驳回', icon: <XCircle size={16} /> },
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => setFilter(item.key as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === item.key
                ? 'bg-primary-100 text-primary-700'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {item.icon}
            {item.label}
            {item.key === 'pending' && achievements.length > 0 && (
              <span className="bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                {achievements.length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {achievements.map((achievement) => {
          const dimInfo = achievement.dimension
            ? DIMENSIONS.find((d) => d.key === achievement.dimension)
            : null;
          const typeInfo = ACHIEVEMENT_TYPES[achievement.type];

          return (
            <div
              key={achievement.id}
              className="bg-white rounded-2xl shadow-sm p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${dimInfo?.color || '#f59e0b'}15` }}
                >
                  <Award size={24} style={{ color: dimInfo?.color || '#f59e0b' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-gray-800 truncate">{achievement.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-500">
                    <span>{typeInfo.label}</span>
                    {dimInfo && (
                      <>
                        <span>·</span>
                        <span
                          className="px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: `${dimInfo.color}15`, color: dimInfo.color }}
                        >
                          {dimInfo.name}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-2 line-clamp-2">{achievement.description}</p>

                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                    <div className="flex items-center gap-2">
                      <User size={14} className="text-gray-400" />
                      <span className="text-xs text-gray-500">{achievement.studentName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-gray-400" />
                      <span className="text-xs text-gray-400">
                        {new Date(achievement.createdAt).toLocaleDateString('zh-CN')}
                      </span>
                    </div>
                  </div>

                  {filter === 'pending' && (
                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={() => openReview(achievement)}
                        className="flex-1 py-2 bg-primary-50 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-100 transition-colors"
                      >
                        立即审核
                      </button>
                    </div>
                  )}

                  {filter !== 'pending' && achievement.reviewRemark && (
                    <div
                      className={`mt-3 p-2.5 rounded-lg text-xs ${
                        achievement.status === 'approved'
                          ? 'bg-green-50 text-green-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      审核意见：{achievement.reviewRemark}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {achievements.length === 0 && (
        <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
          <CheckCircle className="mx-auto text-green-300 mb-4" size={48} />
          <p className="text-gray-500">
            {filter === 'pending' ? '暂无待审核的事迹' : filter === 'approved' ? '暂无已通过的事迹' : '暂无已驳回的事迹'}
          </p>
        </div>
      )}

      {showModal && selectedAchievement && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h2 className="text-lg font-semibold text-gray-800">审核成长事迹</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-medium">
                    {selectedAchievement.studentName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">{selectedAchievement.studentName}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(selectedAchievement.createdAt).toLocaleDateString('zh-CN')}
                    </p>
                  </div>
                </div>
                <h3 className="font-semibold text-gray-800">{selectedAchievement.title}</h3>
                <p className="text-sm text-gray-600 mt-2">{selectedAchievement.description}</p>
                <div className="flex items-center gap-3 mt-3 text-xs text-gray-500">
                  <span className="px-2 py-1 bg-white rounded">
                    {ACHIEVEMENT_TYPES[selectedAchievement.type].label}
                  </span>
                  {selectedAchievement.dimension && (
                    <span
                      className="px-2 py-1 rounded"
                      style={{
                        backgroundColor: `${
                          DIMENSIONS.find((d) => d.key === selectedAchievement.dimension)?.color
                        }15`,
                        color: DIMENSIONS.find((d) => d.key === selectedAchievement.dimension)?.color,
                      }}
                    >
                      {DIMENSIONS.find((d) => d.key === selectedAchievement.dimension)?.name}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  加分（审核后生效）
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={reviewScore}
                  onChange={(e) => setReviewScore(Number(e.target.value))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  审核意见
                </label>
                <textarea
                  value={reviewRemark}
                  onChange={(e) => setReviewRemark(e.target.value)}
                  placeholder="请输入审核意见（可选）"
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => handleReview('rejected')}
                  disabled={submitting}
                  className="flex-1 py-2.5 border border-red-300 text-red-600 rounded-lg font-medium hover:bg-red-50 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <XCircle size={18} />
                  驳回
                </button>
                <button
                  onClick={() => handleReview('approved')}
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <CheckCircle size={18} />
                  通过
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeacherReview;
