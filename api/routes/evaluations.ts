import { Router } from 'express';
import { db } from '../services/DatabaseService';
import type { ApiResponse, Evaluation } from '../../shared/types';
import { DIMENSIONS } from '../../shared/types';

const router = Router();

router.get('/dimensions', (_req, res) => {
  try {
    const response: ApiResponse<typeof DIMENSIONS> = {
      success: true,
      data: DIMENSIONS,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取维度列表失败',
    } as ApiResponse<null>);
  }
});

router.get('/student/:studentId', (req, res) => {
  try {
    const { studentId } = req.params;
    const evaluations = db.getEvaluationsByStudent(studentId);

    const response: ApiResponse<Evaluation[]> = {
      success: true,
      data: evaluations,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取评价记录失败',
    } as ApiResponse<null>);
  }
});

router.post('/', (req, res) => {
  try {
    const { studentId, teacherId, teacherName, dimension, score, maxScore, title, description, evidence } = req.body;

    if (!studentId || !teacherId || !dimension || score === undefined || score === null || !title || !description) {
      return res.status(400).json({
        success: false,
        error: '缺少必要参数',
      } as ApiResponse<null>);
    }

    if (typeof score !== 'number' || score < 0 || score > 100) {
      return res.status(400).json({
        success: false,
        error: '评分必须在 0-100 之间',
      } as ApiResponse<null>);
    }

    const evaluation = db.addEvaluation({
      studentId,
      teacherId,
      teacherName,
      dimension,
      score,
      maxScore: maxScore || 100,
      title,
      description,
      evidence,
    });

    const response: ApiResponse<Evaluation> = {
      success: true,
      data: evaluation,
      message: '评价提交成功',
    };
    res.status(201).json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '提交评价失败',
    } as ApiResponse<null>);
  }
});

export default router;
