import { useState, useEffect } from 'react';
import { Download, Calendar, User, Clock, FileText } from 'lucide-react';
import { RadarChart } from '../../components/charts/RadarChart';
import { useAuthStore } from '../../store/useAuthStore';
import { reportsApi } from '../../services/api';
import { DIMENSIONS, type ComprehensiveReport } from '../../../shared/types';

export function StudentReport() {
  const { user } = useAuthStore();
  const [report, setReport] = useState<ComprehensiveReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    loadReport();
  }, [user]);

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

  if (loading) {
    return <div className="flex items-center justify-center h-96 animate-pulse text-gray-500">加载中...</div>;
  }

  if (!report) {
    return <div className="text-center py-20 text-gray-500">暂无报告数据</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">综合素质报告</h1>
          <p className="text-gray-500 mt-1 flex items-center gap-2">
            <Calendar size={16} />
            {report.semester}
          </p>
        </div>
        <button className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors">
          <Download size={18} />
          下载报告
        </button>
      </div>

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
                return (
                  <div key={dim.dimension} className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: dimInfo?.color }}
                        />
                        <span className="font-medium text-gray-700">{dimInfo?.name}</span>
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
                      共 {dim.evaluationCount} 条评价记录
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
        <h3 className="text-lg font-semibold text-gray-800 mb-4">评价记录明细</h3>
        <div className="space-y-3">
          {report.evaluations.slice(0, 8).map((evaluation) => {
            const dimInfo = DIMENSIONS.find((d) => d.key === evaluation.dimension);
            return (
              <div
                key={evaluation.id}
                className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl"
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
                    <h4 className="font-medium text-gray-800">{evaluation.title}</h4>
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
                    {new Date(evaluation.createdAt).toLocaleDateString('zh-CN')}
                  </p>
                  <p className="text-xs text-gray-400">{evaluation.teacherName}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {report.achievements.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            成长事迹（已通过）
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {report.achievements.map((achievement) => {
              const dimInfo = achievement.dimension
                ? DIMENSIONS.find((d) => d.key === achievement.dimension)
                : null;
              return (
                <div
                  key={achievement.id}
                  className="flex items-center gap-3 p-4 bg-green-50 rounded-xl border border-green-100"
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${dimInfo?.color || '#10B981'}20` }}
                  >
                    <span style={{ color: dimInfo?.color || '#10B981' }}>🏆</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-800 truncate">{achievement.title}</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {new Date(achievement.createdAt).toLocaleDateString('zh-CN')}
                    </p>
                  </div>
                  {achievement.scoreBonus && (
                    <span className="text-green-600 font-bold">+{achievement.scoreBonus}分</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentReport;
