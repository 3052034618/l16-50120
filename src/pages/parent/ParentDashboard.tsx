import { useState, useEffect } from 'react';
import { User, Calendar, Award, MessageSquare, ChevronRight, FileText } from 'lucide-react';
import { RadarChart } from '../../components/charts/RadarChart';
import { useAuthStore } from '../../store/useAuthStore';
import { studentsApi, reportsApi, messagesApi } from '../../services/api';
import { DIMENSIONS, type Student, type ComprehensiveReport } from '../../../shared/types';

export function ParentDashboard() {
  const { user } = useAuthStore();
  const [child, setChild] = useState<Student | null>(null);
  const [report, setReport] = useState<ComprehensiveReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user || !user.childId) return;
    try {
      const [childData, reportData] = await Promise.all([
        studentsApi.getStudent(user.childId),
        reportsApi.getStudentReport(user.childId),
      ]);
      setChild(childData);
      setReport(reportData);
    } catch (err) {
      console.error('加载失败', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96 animate-pulse text-gray-500">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">家长中心</h1>
        <p className="text-gray-500 mt-1">欢迎，{user?.name}家长</p>
      </div>

      {child && (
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
              <p className="text-3xl font-bold">{report?.totalScore || '--'}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: '德育', value: report?.dimensions?.[0]?.score || '--', color: 'text-red-500', bg: 'bg-red-50' },
          { label: '智育', value: report?.dimensions?.[1]?.score || '--', color: 'text-blue-500', bg: 'bg-blue-50' },
          { label: '体育', value: report?.dimensions?.[2]?.score || '--', color: 'text-green-500', bg: 'bg-green-50' },
          { label: '美育', value: report?.dimensions?.[3]?.score || '--', color: 'text-purple-500', bg: 'bg-purple-50' },
          { label: '劳育', value: report?.dimensions?.[4]?.score || '--', color: 'text-amber-500', bg: 'bg-amber-50' },
          { label: '创新', value: report?.dimensions?.[5]?.score || '--', color: 'text-cyan-500', bg: 'bg-cyan-50' },
        ].map((item, index) => (
          <div key={index} className="bg-white rounded-2xl shadow-sm p-5">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">{item.label}</span>
              <span className={`text-2xl font-bold ${item.color}`}>{item.value}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">综合素质画像</h3>
          <div className="flex justify-center">
            {report && (
              <RadarChart
                data={report.dimensions.map((d) => ({
                  dimension: d.dimension,
                  score: d.score,
                }))}
                size={280}
              />
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">快速操作</h3>
          <div className="space-y-3">
            {[
              { icon: <FileText size={20} />, label: '查看综合素质报告', color: 'text-primary-500', bg: 'bg-primary-50' },
              { icon: <Award size={20} />, label: '查看成长事迹', color: 'text-amber-500', bg: 'bg-amber-50' },
              { icon: <MessageSquare size={20} />, label: '与班主任沟通', color: 'text-green-500', bg: 'bg-green-50' },
              { icon: <Calendar size={20} />, label: '查看评价记录', color: 'text-purple-500', bg: 'bg-purple-50' },
            ].map((item, index) => (
              <div
                key={index}
                className="flex items-center gap-4 p-4 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors group"
              >
                <div className={`${item.bg} ${item.color} w-11 h-11 rounded-xl flex items-center justify-center`}>
                  {item.icon}
                </div>
                <span className="flex-1 font-medium text-gray-700">{item.label}</span>
                <ChevronRight size={18} className="text-gray-400 group-hover:text-gray-600" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">教师评语</h3>
        <div className="bg-amber-50 rounded-xl p-5 border border-amber-100">
          <p className="text-gray-700 leading-relaxed">{report?.teacherComment || '暂无评语'}</p>
          <p className="text-right text-sm text-gray-500 mt-3">—— 班主任</p>
        </div>
      </div>
    </div>
  );
}

export default ParentDashboard;
