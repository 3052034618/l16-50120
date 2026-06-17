import { Router } from 'express';
import { reportService } from '../services/ReportService';
import type { ApiResponse, ComprehensiveReport, ClassStats, GradeStats } from '../../shared/types';

const router = Router();

router.get('/student/:studentId', (req, res) => {
  try {
    const { studentId } = req.params;
    const report = reportService.generateStudentReport(studentId);

    if (!report) {
      return res.status(404).json({
        success: false,
        error: '学生不存在',
      } as ApiResponse<null>);
    }

    const response: ApiResponse<ComprehensiveReport> = {
      success: true,
      data: report,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '生成报告失败',
    } as ApiResponse<null>);
  }
});

router.get('/class/:classId', (req, res) => {
  try {
    const { classId } = req.params;
    const stats = reportService.getClassStats(classId);

    if (!stats) {
      return res.status(404).json({
        success: false,
        error: '班级不存在',
      } as ApiResponse<null>);
    }

    const response: ApiResponse<ClassStats> = {
      success: true,
      data: stats,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取班级统计失败',
    } as ApiResponse<null>);
  }
});

router.get('/grade/:gradeId', (req, res) => {
  try {
    const { gradeId } = req.params;
    const stats = reportService.getGradeStats(gradeId);

    if (!stats) {
      return res.status(404).json({
        success: false,
        error: '年级不存在',
      } as ApiResponse<null>);
    }

    const response: ApiResponse<GradeStats> = {
      success: true,
      data: stats,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取年级统计失败',
    } as ApiResponse<null>);
  }
});

export default router;
