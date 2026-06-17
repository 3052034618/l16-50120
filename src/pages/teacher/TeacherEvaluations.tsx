import { useState, useEffect } from 'react';
import { Plus, Search, User, ChevronDown, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { studentsApi, evaluationsApi } from '../../services/api';
import { DIMENSIONS, type Student, type EvaluationDimension } from '../../../shared/types';

export function TeacherEvaluations() {
  const { user } = useAuthStore();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState({
    dimension: 'moral' as EvaluationDimension,
    title: '',
    description: '',
    score: 80,
    maxScore: 100,
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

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

  const handleEvaluate = (student: Student) => {
    setSelectedStudent(student);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !user) return;

    setSubmitting(true);
    try {
      await evaluationsApi.createEvaluation({
        studentId: selectedStudent.id,
        teacherId: user.id,
        teacherName: user.name,
        dimension: formData.dimension,
        title: formData.title,
        description: formData.description,
        score: formData.score,
        maxScore: formData.maxScore,
      });
      setSuccessMsg('评价提交成功！');
      setTimeout(() => {
        setShowModal(false);
        setSuccessMsg('');
        setFormData({
          dimension: 'moral',
          title: '',
          description: '',
          score: 80,
          maxScore: 100,
        });
        setSelectedStudent(null);
      }, 1500);
    } catch (err) {
      console.error('提交失败', err);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredStudents = students.filter(
    (s) => s.name.includes(searchQuery) || s.studentNo.includes(searchQuery)
  );

  if (loading) {
    return <div className="flex items-center justify-center h-96 animate-pulse text-gray-500">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">评价录入</h1>
          <p className="text-gray-500 mt-1">为学生记录各维度评价</p>
        </div>
      </div>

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
          <div className="col-span-6 text-center">各维度评价数量</div>
          <div className="col-span-2 text-center">操作</div>
        </div>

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
                  {DIMENSIONS.map((dim) => (
                    <div
                      key={dim.key}
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-medium"
                      style={{ backgroundColor: `${dim.color}15`, color: dim.color }}
                    >
                      {Math.floor(Math.random() * 5) + 1}
                    </div>
                  ))}
                </div>
              </div>
              <div className="col-span-2 text-center">
                <button
                  onClick={() => handleEvaluate(student)}
                  className="px-4 py-2 bg-primary-50 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-100 transition-colors inline-flex items-center gap-1"
                >
                  <Plus size={16} />
                  评价
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showModal && selectedStudent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h2 className="text-lg font-semibold text-gray-800">录入评价</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            {successMsg ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                  <span className="text-green-600 text-2xl">✓</span>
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
                    <p className="text-sm text-gray-500">学号：{selectedStudent.studentNo}</p>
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
                        className={`p-3 rounded-xl border-2 text-center transition-all ${
                          formData.dimension === dim.key
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div
                          className="w-8 h-8 rounded-lg mx-auto mb-1.5 flex items-center justify-center"
                          style={{ backgroundColor: `${dim.color}20` }}
                        >
                          <span style={{ color: dim.color }} className="text-sm font-bold">
                            {dim.name.charAt(0)}
                          </span>
                        </div>
                        <span className="text-xs text-gray-700">{dim.name}</span>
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
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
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
                    placeholder="请详细描述学生表现..."
                    rows={4}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    评分：{formData.score} 分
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
                  <div className="flex justify-between text-xs text-gray-400 mt-1">
                    <span>0</span>
                    <span>50</span>
                    <span>100</span>
                  </div>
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
