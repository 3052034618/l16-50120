import { useState, useEffect } from 'react';
import { Search, Users, Plus, ChevronRight } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { studentsApi } from '../../services/api';
import { DIMENSIONS, type Student, type EvaluationDimension } from '../../../shared/types';

export function TeacherStudents() {
  const { user } = useAuthStore();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dimensionFilter, setDimensionFilter] = useState<EvaluationDimension | 'all'>('all');

  useEffect(() => {
    if (!user) return;
    loadStudents();
  }, [user]);

  const loadStudents = async () => {
    if (!user) return;
    try {
      const data = await studentsApi.getStudentsByClass(user.classId || 'class001');
      setStudents(data);
    } catch (err) {
      console.error('加载失败', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter((s) =>
    s.name.includes(searchQuery) || s.studentNo.includes(searchQuery)
  );

  if (loading) {
    return <div className="flex items-center justify-center h-96 animate-pulse text-gray-500">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">学生列表</h1>
          <p className="text-gray-500 mt-1">
            共 {students.length} 名学生
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="搜索学生姓名或学号..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
          />
        </div>
        <div className="flex gap-1.5 bg-white rounded-xl p-1 border border-gray-200">
          <button
            onClick={() => setDimensionFilter('all')}
            className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
              dimensionFilter === 'all' ? 'bg-primary-100 text-primary-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            全部
          </button>
          {DIMENSIONS.map((dim) => (
            <button
              key={dim.key}
              onClick={() => setDimensionFilter(dim.key)}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                dimensionFilter === dim.key ? 'bg-primary-100 text-primary-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {dim.name}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="grid grid-cols-12 text-sm text-gray-500 font-medium px-6 py-3 bg-gray-50 border-b border-gray-100">
          <div className="col-span-3">学生信息</div>
          {DIMENSIONS.slice(0, 4).map((dim) => (
            <div key={dim.key} className="col-span-2 text-center">
              {dim.name}
            </div>
          ))}
          <div className="col-span-1 text-center">综合</div>
        </div>

        <div className="divide-y divide-gray-50">
          {filteredStudents.map((student, index) => {
            const scores = DIMENSIONS.map(() => Math.floor(Math.random() * 30) + 70);
            const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

            return (
              <div
                key={student.id}
                className="grid grid-cols-12 items-center px-6 py-4 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div className="col-span-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-medium">
                    {student.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">{student.name}</p>
                    <p className="text-xs text-gray-400">学号：{student.studentNo}</p>
                  </div>
                </div>
                {scores.slice(0, 4).map((score, i) => (
                  <div key={i} className="col-span-2 text-center">
                    <span
                      className="text-sm font-semibold"
                      style={{ color: DIMENSIONS[i].color }}
                    >
                      {score}
                    </span>
                  </div>
                ))}
                <div className="col-span-1 text-center">
                  <span className={`text-sm font-bold ${
                    avgScore >= 85 ? 'text-green-600' : avgScore >= 70 ? 'text-blue-600' : 'text-amber-600'
                  }`}>
                    {avgScore}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {filteredStudents.length === 0 && (
          <div className="py-16 text-center text-gray-500">
            <Users className="mx-auto mb-3 text-gray-300" size={48} />
            <p>未找到匹配的学生</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default TeacherStudents;
