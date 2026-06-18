import {
  students,
  teachers,
  parents,
  admins,
  classes,
  evaluations,
  achievements,
  messages,
} from '../data/mockData';
import type {
  Student,
  Teacher,
  Parent,
  Admin,
  Evaluation,
  Achievement,
  Message,
  ClassInfo,
  UserRole,
  ReviewFeedback,
} from '../../shared/types';

class DatabaseService {
  private students: Student[] = [...students];
  private teachers: Teacher[] = [...teachers];
  private parents: Parent[] = [...parents];
  private admins: Admin[] = [...admins];
  private classes: ClassInfo[] = [...classes];
  private evaluations: Evaluation[] = [...evaluations];
  private achievements: Achievement[] = [...achievements];
  private messages: Message[] = [...messages];
  private reviewFeedbacks: ReviewFeedback[] = [];

  getStudents(): Student[] {
    return this.students;
  }

  getStudentById(id: string): Student | undefined {
    return this.students.find(s => s.id === id);
  }

  getStudentsByClass(classId: string): Student[] {
    return this.students.filter(s => s.classId === classId);
  }

  getTeachers(): Teacher[] {
    return this.teachers;
  }

  getTeacherById(id: string): Teacher | undefined {
    return this.teachers.find(t => t.id === id);
  }

  getParents(): Parent[] {
    return this.parents;
  }

  getParentById(id: string): Parent | undefined {
    return this.parents.find(p => p.id === id);
  }

  getAdmins(): Admin[] {
    return this.admins;
  }

  getAdminById(id: string): Admin | undefined {
    return this.admins.find(a => a.id === id);
  }

  getClasses(): ClassInfo[] {
    return this.classes;
  }

  getClassById(id: string): ClassInfo | undefined {
    return this.classes.find(c => c.id === id);
  }

  getClassesByGrade(gradeId: string): ClassInfo[] {
    return this.classes.filter(c => c.gradeId === gradeId);
  }

  getEvaluations(): Evaluation[] {
    return this.evaluations;
  }

  getEvaluationsByStudent(studentId: string): Evaluation[] {
    return this.evaluations
      .filter(e => e.studentId === studentId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  addEvaluation(evaluation: Omit<Evaluation, 'id' | 'createdAt' | 'updatedAt'>): Evaluation {
    const newEvaluation: Evaluation = {
      ...evaluation,
      id: 'e' + Date.now(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.evaluations.push(newEvaluation);
    return newEvaluation;
  }

  getAchievements(): Achievement[] {
    return this.achievements;
  }

  getAchievementsByStudent(studentId: string): Achievement[] {
    return this.achievements
      .filter(a => a.studentId === studentId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getPendingAchievements(): Achievement[] {
    return this.achievements
      .filter(a => a.status === 'pending')
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  addAchievement(achievement: Omit<Achievement, 'id' | 'status' | 'createdAt'>): Achievement {
    const newAchievement: Achievement = {
      ...achievement,
      id: 'a' + Date.now(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.achievements.push(newAchievement);
    return newAchievement;
  }

  reviewAchievement(
    id: string,
    status: 'approved' | 'rejected',
    reviewerId: string,
    reviewerName: string,
    reviewRemark?: string,
    scoreBonus?: number
  ): Achievement | undefined {
    const achievement = this.achievements.find(a => a.id === id);
    if (achievement) {
      achievement.status = status;
      achievement.reviewerId = reviewerId;
      achievement.reviewerName = reviewerName;
      achievement.reviewRemark = reviewRemark;
      achievement.reviewedAt = new Date().toISOString();
      if (status === 'approved' && scoreBonus !== undefined) {
        achievement.scoreBonus = scoreBonus;
      }
    }
    return achievement;
  }

  getMessages(): Message[] {
    return this.messages;
  }

  getMessagesByConversation(conversationId: string): Message[] {
    return this.messages
      .filter(m => m.conversationId === conversationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  getConversations(userId: string) {
    const userMessages = this.messages.filter(
      m => m.senderId === userId || m.receiverId === userId
    );

    const conversationMap = new Map<string, Message[]>();
    userMessages.forEach(msg => {
      const msgs = conversationMap.get(msg.conversationId) || [];
      msgs.push(msg);
      conversationMap.set(msg.conversationId, msgs);
    });

    const conversations = Array.from(conversationMap.entries()).map(([id, msgs]) => {
      const sortedMsgs = msgs.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      const lastMessage = sortedMsgs[0];
      const otherParticipantId =
        lastMessage.senderId === userId ? lastMessage.receiverId : lastMessage.senderId;
      const otherParticipantName =
        lastMessage.senderId === userId ? lastMessage.receiverName : lastMessage.senderName;

      const unreadCount = msgs.filter(m => m.receiverId === userId && !m.isRead).length;

      return {
        id,
        participants: [userId, otherParticipantId],
        participantNames: [otherParticipantName || ''],
        lastMessage,
        unreadCount,
        updatedAt: lastMessage.createdAt,
        otherUserId: otherParticipantId,
        otherUserName: otherParticipantName,
      };
    });

    return conversations.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  sendMessage(
    senderId: string,
    senderName: string,
    receiverId: string,
    receiverName: string,
    content: string
  ): Message {
    const conversationId =
      senderId < receiverId
        ? `conv_${senderId}_${receiverId}`
        : `conv_${receiverId}_${senderId}`;

    const newMessage: Message = {
      id: 'm' + Date.now(),
      senderId,
      senderName,
      receiverId,
      receiverName,
      content,
      isRead: false,
      conversationId,
      createdAt: new Date().toISOString(),
    };
    this.messages.push(newMessage);
    return newMessage;
  }

  markMessagesAsRead(conversationId: string, userId: string): void {
    this.messages.forEach(msg => {
      if (msg.conversationId === conversationId && msg.receiverId === userId) {
        msg.isRead = true;
      }
    });
  }

  findUser(username: string, role: UserRole) {
    switch (role) {
      case 'student':
        return this.students.find(s => s.username === username);
      case 'teacher':
        return this.teachers.find(t => t.username === username);
      case 'parent':
        return this.parents.find(p => p.username === username);
      case 'admin':
        return this.admins.find(a => a.username === username);
      default:
        return null;
    }
  }

  addReviewFeedback(data: Omit<ReviewFeedback, 'id' | 'createdAt' | 'updatedAt'>): ReviewFeedback {
    const existing = this.reviewFeedbacks.find(
      f => f.targetType === data.targetType && f.targetId === data.targetId && f.parentId === data.parentId
    );
    const now = new Date().toISOString();
    if (existing) {
      existing.status = data.status;
      existing.comment = data.comment;
      existing.updatedAt = now;
      return existing;
    }
    const fb: ReviewFeedback = {
      id: 'rf' + Date.now(),
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    this.reviewFeedbacks.push(fb);
    return fb;
  }

  getReviewFeedbacksByStudent(studentId: string): ReviewFeedback[] {
    return this.reviewFeedbacks.filter(f => f.studentId === studentId);
  }

  getReviewFeedbacksByClass(classId: string): ReviewFeedback[] {
    const studentIdsInClass = new Set(this.getStudentsByClass(classId).map(s => s.id));
    return this.reviewFeedbacks.filter(f => studentIdsInClass.has(f.studentId));
  }

  getReviewFeedbacksByTargets(targets: { type: 'evaluation' | 'achievement'; id: string }[]): ReviewFeedback[] {
    const keySet = new Set(targets.map(t => `${t.type}:${t.id}`));
    return this.reviewFeedbacks.filter(f => keySet.has(`${f.targetType}:${f.targetId}`));
  }
}

export const db = new DatabaseService();
