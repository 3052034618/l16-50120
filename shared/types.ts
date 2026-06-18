export type UserRole = 'student' | 'teacher' | 'parent' | 'admin';

export type EvaluationDimension = 'moral' | 'intellectual' | 'physical' | 'aesthetic' | 'labor' | 'innovation';

export interface DimensionInfo {
  key: EvaluationDimension;
  name: string;
  color: string;
  icon: string;
  description: string;
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar?: string;
  username: string;
  email?: string;
  phone?: string;
  classId?: string;
  classIds?: string[];
  studentIds?: string[];
  isHeadTeacher?: boolean;
  title?: string;
}

export interface Student extends User {
  role: 'student';
  studentNo: string;
  classId: string;
  gradeId: string;
  grade: number;
  className: string;
  gender: 'male' | 'female';
  birthday?: string;
}

export interface Teacher extends User {
  role: 'teacher';
  teacherNo: string;
  title?: string;
  classIds: string[];
  isHeadTeacher: boolean;
}

export interface Parent extends User {
  role: 'parent';
  studentIds: string[];
  relation: string;
}

export interface Admin extends User {
  role: 'admin';
  department?: string;
}

export interface Evaluation {
  id: string;
  studentId: string;
  teacherId: string;
  teacherName?: string;
  dimension: EvaluationDimension;
  score: number;
  maxScore: number;
  title: string;
  description: string;
  evidence?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Achievement {
  id: string;
  studentId: string;
  studentName?: string;
  type: 'award' | 'competition' | 'volunteer' | 'other';
  title: string;
  description: string;
  dimension?: EvaluationDimension;
  scoreBonus?: number;
  evidenceUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewRemark?: string;
  reviewerId?: string;
  reviewerName?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  senderName?: string;
  receiverId: string;
  receiverName?: string;
  content: string;
  isRead: boolean;
  createdAt: string;
  conversationId: string;
}

export interface Conversation {
  id: string;
  participants: string[];
  participantNames?: string[];
  lastMessage?: Message;
  unreadCount: number;
  updatedAt: string;
  otherUserId?: string;
  otherUserName?: string;
  otherUserAvatar?: string;
}

export interface ComprehensiveReport {
  studentId: string;
  studentName?: string;
  className?: string;
  semester: string;
  dimensions: {
    dimension: EvaluationDimension;
    score: number;
    maxScore: number;
    level: string;
    evaluationCount: number;
  }[];
  totalScore: number;
  overallLevel: string;
  teacherComment: string;
  achievements: Achievement[];
  evaluations: Evaluation[];
  generatedAt: string;
}

export interface ClassStats {
  classId: string;
  className: string;
  studentCount: number;
  averageScores: Record<EvaluationDimension, number>;
  overallAverage: number;
  totalEvaluations?: number;
  gradeId?: string;
  gradeName?: string;
  distribution: {
    excellent: number;
    good: number;
    average: number;
    needsImprovement: number;
  };
}

export interface TalentStudent {
  studentId: string;
  studentName: string;
  className: string;
  talentDimensions: EvaluationDimension[];
  highlights: string[];
  score: number;
}

export interface ClassInfo {
  id: string;
  name: string;
  gradeId: string;
  gradeName: string;
  headTeacherId: string;
  headTeacherName: string;
  studentCount: number;
}

export interface GradeStats {
  gradeId: string;
  gradeName: string;
  classCount: number;
  studentCount: number;
  averageScores: Record<EvaluationDimension, number>;
  overallAverage: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
  role: UserRole;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export type ReviewStatus = 'unchecked' | 'checked' | 'question';

export interface ReviewFeedback {
  id: string;
  targetType: 'evaluation' | 'achievement';
  targetId: string;
  studentId: string;
  parentId: string;
  parentName: string;
  status: ReviewStatus;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export type TrendGranularity = 'month' | 'semester';

export interface TrendPoint {
  period: string;
  periodLabel: string;
  dimensionAverages: Record<EvaluationDimension, number>;
  overallAverage: number;
  evaluationCount: number;
  achievementCount: number;
}

export interface TrendData {
  granularity: TrendGranularity;
  scope: 'school' | 'grade' | 'class';
  scopeId: string;
  scopeName: string;
  points: TrendPoint[];
}

export const DIMENSIONS: DimensionInfo[] = [
  { key: 'moral', name: '德育', color: '#EF4444', icon: 'Heart', description: '思想品德、道德品质、行为规范' },
  { key: 'intellectual', name: '智育', color: '#3B82F6', icon: 'BookOpen', description: '学业成绩、学习能力、思维品质' },
  { key: 'physical', name: '体育', color: '#10B981', icon: 'Dumbbell', description: '身体素质、运动技能、健康习惯' },
  { key: 'aesthetic', name: '美育', color: '#8B5CF6', icon: 'Palette', description: '艺术素养、审美能力、文化修养' },
  { key: 'labor', name: '劳育', color: '#F59E0B', icon: 'Hammer', description: '劳动观念、劳动技能、实践能力' },
  { key: 'innovation', name: '创新', color: '#EC4899', icon: 'Lightbulb', description: '创新思维、实践能力、科学探索' },
];

export const ACHIEVEMENT_TYPES = {
  award: { label: '获奖证书', icon: 'Award' },
  competition: { label: '参赛记录', icon: 'Trophy' },
  volunteer: { label: '志愿服务', icon: 'Users' },
  other: { label: '其他', icon: 'Star' },
};
