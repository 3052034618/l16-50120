import type {
  User,
  Student,
  Teacher,
  Parent,
  Evaluation,
  Achievement,
  ComprehensiveReport,
  ClassStats,
  Message,
  Conversation,
  TalentStudent,
  ClassInfo,
  DimensionInfo,
  ApiResponse,
  LoginRequest,
  LoginResponse,
  ReviewFeedback,
  TrendData,
  TrendGranularity,
} from '../../shared/types';

const BASE_URL = '/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('auth-storage');
  let authToken = '';
  if (token) {
    try {
      const parsed = JSON.parse(token);
      authToken = parsed.state?.token || '';
    } catch {
      // ignore
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  if (options.headers) {
    if (options.headers instanceof Headers) {
      options.headers.forEach((value, key) => {
        headers[key] = value;
      });
    } else if (Array.isArray(options.headers)) {
      options.headers.forEach(([key, value]) => {
        headers[key] = value;
      });
    } else {
      Object.assign(headers, options.headers);
    }
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || data.message || '请求失败');
  }

  return data.data;
}

export const authApi = {
  login: (data: LoginRequest): Promise<LoginResponse> =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getProfile: (): Promise<User> => request('/auth/profile'),
};

export const studentsApi = {
  getStudents: (classId?: string, gradeId?: string): Promise<Student[]> => {
    const params = new URLSearchParams();
    if (classId) params.set('classId', classId);
    if (gradeId) params.set('gradeId', gradeId);
    const query = params.toString() ? `?${params.toString()}` : '';
    return request(`/students${query}`);
  },

  getStudentsByClass: (classId: string): Promise<Student[]> =>
    request(`/students?classId=${classId}`),

  getStudent: (id: string): Promise<Student> => request(`/students/${id}`),
};

export const evaluationsApi = {
  getDimensions: (): Promise<DimensionInfo[]> => request('/evaluations/dimensions'),

  getStudentEvaluations: (studentId: string): Promise<Evaluation[]> =>
    request(`/evaluations/student/${studentId}`),

  createEvaluation: (data: Omit<Evaluation, 'id' | 'createdAt' | 'updatedAt'>): Promise<Evaluation> =>
    request('/evaluations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const achievementsApi = {
  getStudentAchievements: (studentId: string): Promise<Achievement[]> =>
    request(`/achievements/student/${studentId}`),

  getPendingAchievements: (): Promise<Achievement[]> => request('/achievements/pending'),

  getAllAchievements: (): Promise<Achievement[]> => request('/achievements'),

  createAchievement: (
    data: Omit<Achievement, 'id' | 'status' | 'createdAt'>
  ): Promise<Achievement> =>
    request('/achievements', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  reviewAchievement: (
    id: string,
    data: {
      status: 'approved' | 'rejected';
      reviewRemark?: string;
      scoreBonus?: number;
      reviewerId: string;
      reviewerName: string;
    }
  ): Promise<Achievement> =>
    request(`/achievements/${id}/review`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

export const reportsApi = {
  getStudentReport: (studentId: string): Promise<ComprehensiveReport> =>
    request(`/reports/student/${studentId}`),

  getClassStats: (classId: string): Promise<ClassStats> =>
    request(`/reports/class/${classId}`),

  getGradeStats: (gradeId?: string): Promise<any> => {
    const query = gradeId ? `?gradeId=${gradeId}` : '';
    return request(`/reports/grade${query}`);
  },
};

export const messagesApi = {
  getConversations: (userId: string): Promise<Conversation[]> =>
    request(`/messages/conversations?userId=${userId}`),

  getMessages: (conversationId: string): Promise<Message[]> =>
    request(`/messages/${conversationId}`),

  sendMessage: (data: {
    senderId: string;
    senderName: string;
    receiverId: string;
    receiverName: string;
    content: string;
  }): Promise<Message> =>
    request('/messages', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const adminApi = {
  getDashboardStats: (): Promise<any> => request('/admin/stats'),

  getStats: (): Promise<any> => request('/admin/stats'),

  getTalents: (gradeId?: string): Promise<TalentStudent[]> => {
    const query = gradeId ? `?gradeId=${gradeId}` : '';
    return request(`/admin/talents${query}`);
  },

  getClasses: (): Promise<ClassInfo[]> => request('/admin/classes'),

  getTeachers: (): Promise<Teacher[]> => request('/admin/teachers'),

  getParents: (): Promise<Parent[]> => request('/admin/parents'),

  getClassDetail: (classId: string): Promise<{
    classInfo: ClassInfo;
    students: Student[];
    studentStats: Array<{
      id: string;
      name: string;
      studentNo: string;
      evaluationCount: number;
      avgScores: Record<string, number>;
    }>;
    totalEvaluations: number;
    totalApprovedAchievements: number;
    evaluations: Evaluation[];
    achievements: Achievement[];
    evaluationsByDimension: Record<string, Evaluation[]>;
    achievementsByDimension: Record<string, Achievement[]>;
  }> => request(`/admin/class-detail/${classId}`),
};

export const reviewFeedbackApi = {
  submit: (data: {
    targetType: 'evaluation' | 'achievement';
    targetId: string;
    studentId: string;
    parentId: string;
    parentName: string;
    status: 'unchecked' | 'checked' | 'question';
    comment?: string;
  }): Promise<ReviewFeedback> =>
    request('/review-feedback', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getByStudent: (studentId: string): Promise<ReviewFeedback[]> =>
    request(`/review-feedback/student/${studentId}`),

  getByClass: (classId: string): Promise<ReviewFeedback[]> =>
    request(`/review-feedback/class/${classId}`),

  getBulk: (targets: { type: 'evaluation' | 'achievement'; id: string }[]): Promise<ReviewFeedback[]> =>
    request('/review-feedback/bulk', {
      method: 'POST',
      body: JSON.stringify({ targets }),
    }),
};

export const trendsApi = {
  getTrend: (params: {
    granularity: TrendGranularity;
    scope: 'school' | 'grade' | 'class';
    scopeId?: string;
  }): Promise<TrendData> => {
    const qs = new URLSearchParams();
    qs.set('granularity', params.granularity);
    qs.set('scope', params.scope);
    if (params.scopeId) qs.set('scopeId', params.scopeId);
    return request(`/trends?${qs.toString()}`);
  },
};
