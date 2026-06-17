import { Router } from 'express';
import { reportService } from '../services/ReportService';
import { db } from '../services/DatabaseService';
import type { ApiResponse, TalentStudent, ClassInfo } from '../../shared/types';

const router = Router();

router.get('/stats', (_req, res) => {
  try {
    const stats = reportService.getAdminStats();

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取统计数据失败',
    } as ApiResponse<null>);
  }
});

router.get('/talents', (req, res) => {
  try {
    const { gradeId } = req.query;
    const gradeIdStr = gradeId as string | undefined;
    const talents = reportService.getTalentStudents(gradeIdStr);

    const response: ApiResponse<TalentStudent[]> = {
      success: true,
      data: talents,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取特长生数据失败',
    } as ApiResponse<null>);
  }
});

router.get('/classes', (_req, res) => {
  try {
    const classes = db.getClasses();

    const response: ApiResponse<ClassInfo[]> = {
      success: true,
      data: classes,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取班级列表失败',
    } as ApiResponse<null>);
  }
});

router.get('/teachers', (_req, res) => {
  try {
    const teachers = db.getTeachers();

    const response: ApiResponse<typeof teachers> = {
      success: true,
      data: teachers,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取教师列表失败',
    } as ApiResponse<null>);
  }
});

router.get('/parents', (_req, res) => {
  try {
    const parents = db.getParents();

    const response: ApiResponse<typeof parents> = {
      success: true,
      data: parents,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取家长列表失败',
    } as ApiResponse<null>);
  }
});

router.get('/class-detail/:classId', (req, res) => {
  try {
    const { classId } = req.params;
    const classInfo = db.getClassById(classId);
    if (!classInfo) {
      return res.status(404).json({
        success: false,
        error: '班级不存在',
      } as ApiResponse<null>);
    }

    const students = db.getStudentsByClass(classId);
    const studentIds = students.map(s => s.id);

    const allEvaluations = db.getEvaluations().filter(e => studentIds.includes(e.studentId));
    const allAchievements = db.getAchievements().filter(a => studentIds.includes(a.studentId));

    const evaluationsByDimension: Record<string, typeof allEvaluations> = {};
    allEvaluations.forEach(e => {
      if (!evaluationsByDimension[e.dimension]) {
        evaluationsByDimension[e.dimension] = [];
      }
      evaluationsByDimension[e.dimension].push(e);
    });

    const approvedAchievements = allAchievements.filter(a => a.status === 'approved');
    const achievementsByDimension: Record<string, typeof approvedAchievements> = {};
    approvedAchievements.forEach(a => {
      if (a.dimension) {
        if (!achievementsByDimension[a.dimension]) {
          achievementsByDimension[a.dimension] = [];
        }
        achievementsByDimension[a.dimension].push(a);
      }
    });

    const evaluationsByStudent: Record<string, typeof allEvaluations> = {};
    allEvaluations.forEach(e => {
      if (!evaluationsByStudent[e.studentId]) {
        evaluationsByStudent[e.studentId] = [];
      }
      evaluationsByStudent[e.studentId].push(e);
    });

    const studentStats = students.map(s => {
      const evals = evaluationsByStudent[s.id] || [];
      const dimensionScores: Record<string, number[]> = {};
      evals.forEach(e => {
        if (!dimensionScores[e.dimension]) {
          dimensionScores[e.dimension] = [];
        }
        dimensionScores[e.dimension].push(e.score);
      });
      const avgScores: Record<string, number> = {};
      Object.keys(dimensionScores).forEach(dim => {
        const scores = dimensionScores[dim];
        avgScores[dim] = scores.length > 0
          ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 10) / 10
          : 0;
      });
      return {
        id: s.id,
        name: s.name,
        studentNo: s.studentNo,
        evaluationCount: evals.length,
        avgScores,
      };
    });

    const response = {
      success: true,
      data: {
        classInfo,
        students,
        studentStats,
        totalEvaluations: allEvaluations.length,
        totalApprovedAchievements: approvedAchievements.length,
        evaluations: allEvaluations.sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
        achievements: approvedAchievements.sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
        evaluationsByDimension,
        achievementsByDimension,
      },
    };
    res.json(response);
  } catch (error) {
    console.error('获取班级详情失败', error);
    res.status(500).json({
      success: false,
      error: '获取班级详情失败',
    } as ApiResponse<null>);
  }
});

export default router;
