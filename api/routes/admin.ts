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

export default router;
