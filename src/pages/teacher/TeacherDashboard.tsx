import { useState, useEffect } from 'react';
import { Users, FileText, Award, MessageSquare, TrendingUp, Clock, CheckCircle } from 'lucide-react';
import { RadarChart } from '../../components/charts/RadarChart';
import { useAuthStore } from '../../store/useAuthStore';
import { reportsApi, studentsApi, achievementsApi, messagesApi } from '../../services/api';
import { DIMENSIONS, type Student, type Achievement } from '../../../shared/types';

export function TeacherDashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    studentCount: 0,
    evaluationCount: 0,
    pendingAchievements: 0,
    unreadMessages: 0,
  });
  const [students, setStudents] = useState<Student[]>([]);
  const [pendingAchievements, setPendingAchievements] = useState<Achievement[]>([]);
  const [classAvg, setClassAvg] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    try {
      const [studentsData, pendingData, classStats] = await Promise.all([
        studentsApi.getStudentsByClass(user.classId || 'class001'),
        achievementsApi.getPendingAchievements(),
        reportsApi.getClassStats(user.classId || 'class001'),
      ]);
      setStudents(studentsData);
      setPendingAchievements(pendingData.slice(0, 5));
      setStats({
        studentCount: studentsData.length,
        evaluationCount: classStats.totalEvaluations || 0,
        pendingAchievements: pendingData.length,
        unreadMessages: 3,
      });
      setClassAvg(classStats);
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
    { label: '班级学生', value: stats.studentCount, icon: <Users size={24} />, color: 'bg-blue-500', bgColor: 'bg-blue-50' },
    { label: '评价记录', value: stats.evaluationCount, icon: <FileText size={24} />, color: 'bg-green-500', bgColor: 'bg-green-50' },
    { label: '待审事迹', value: stats.pendingAchievements, icon: <Award size={24} />, color: 'bg-amber-500', bgColor: 'bg-amber-50' },
    { label: '未读消息', value: stats.unreadMessages, icon: <MessageSquare size={24} />, color: 'bg-purple-500', bgColor: 'bg-purple-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">教师工作台</h1>
        <p className="text-gray-500 mt-1">欢迎回来，{user?.name}老师</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, index) => (
          <div key={index} className="bg-white rounded-2xl shadow-sm p-5">
            <div className="flex items-center gap-4">
              <div className={`${card.bgColor} ${card.color} w-12 h-12 rounded-xl flex items-center justify-center text-white`}>
                {card.icon}
              </div>
              <div>
                <p className="text-3xl font-bold text-gray-800">{card.value}</p>
                <p className="text-sm text-gray-500">{card.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">班级综合素质分布</h2>
            <span className="text-sm text-gray-500">平均分雷达图</span>
          </div>
          <div className="flex justify-center">
            {classAvg && (
              <RadarChart
                data={DIMENSIONS.map((dim) => ({
                  dimension: dim.key,
                  score: Math.round(classAvg.averageScores?.[dim.key] || 75),
                }))}
                size={300}
              />
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">待审核成长事迹</h2>
            <span className="text-xs px-2 py-1 bg-amber-100 text-amber-700 rounded-full">
              {stats.pendingAchievements} 条待审
            </span>
          </div>
          <div className="space-y-3">
            {pendingAchievements.length > 0 ? (
              pendingAchievements.map((achievement) => {
                const dimInfo = achievement.dimension
                  ? DIMENSIONS.find((d) => d.key === achievement.dimension)
                  : null;
                return (
                  <div
                    key={achievement.id}
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${dimInfo?.color || '#f59e0b'}20` }}
                    >
                      <Award size={20} style={{ color: dimInfo?.color || '#f59e0b' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800 truncate">{achievement.title}</p>
                      <p className="text-xs text-gray-500">
                        {achievement.studentName} · {new Date(achievement.createdAt).toLocaleDateString('zh-CN')}
                      </p>
                    </div>
                    <button className="text-xs px-3 py-1.5 bg-primary-100 text-primary-700 rounded-lg hover:bg-primary-200 transition-colors">
                      审核
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-gray-500">
                <CheckCircle className="mx-auto mb-2 text-green-400" size={32} />
                <p className="text-sm">暂无待审核事迹</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">班级学生概览</h2>
          <span className="text-sm text-gray-500">共 {students.length} 名学生</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-sm text-gray-500 border-b border-gray-100">
                <th className="pb-3 font-medium">学生</th>
                {DIMENSIONS.slice(0, 4).map((dim) => (
                  <th key={dim.key} className="pb-3 font-medium text-center">
                    <span style={{ color: dim.color }}>{dim.name}</span>
                  </th>
                ))}
                <th className="pb-3 font-medium text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {students.slice(0, 6).map((student) => (
                <tr key={student.id} className="border-b border-gray-50 last:border-0">
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      {student.avatar ? (
                        <img src={student.avatar} alt={student.name} className="w-9 h-9 rounded-full" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center">
                          <Users size={18} className="text-gray-500" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-gray-800">{student.name}</p>
                        <p className="text-xs text-gray-400">学号：{student.studentNo}</p>
                      </div>
                    </div>
                  </td>
                  {DIMENSIONS.slice(0, 4).map((dim) => (
                    <td key={dim.key} className="py-3 text-center">
                      <span
                        className="text-sm font-semibold"
                        style={{ color: dim.color }}
                      >
                        {Math.floor(Math.random() * 30) + 70}
                      </span>
                    </td>
                  ))}
                  <td className="py-3 text-right">
                    <button className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                      评价
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default TeacherDashboard;
