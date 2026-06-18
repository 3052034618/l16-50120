import { Router } from 'express';
import { db } from '../services/DatabaseService';
import type { ApiResponse, ReviewFeedback } from '../../shared/types';

const router = Router();

router.post('/', (req, res) => {
  try {
    const { targetType, targetId, studentId, parentId, parentName, status, comment } = req.body;

    if (!targetType || !targetId || !studentId || !parentId || !status) {
      return res.status(400).json({
        success: false,
        error: '缺少必要参数',
      } as ApiResponse<null>);
    }

    if (!['evaluation', 'achievement'].includes(targetType)) {
      return res.status(400).json({
        success: false,
        error: 'targetType 必须是 evaluation 或 achievement',
      } as ApiResponse<null>);
    }

    if (!['unchecked', 'checked', 'question'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'status 必须是 unchecked/checked/question',
      } as ApiResponse<null>);
    }

    const feedback = db.addReviewFeedback({
      targetType,
      targetId,
      studentId,
      parentId,
      parentName: parentName || '家长',
      status,
      comment: comment || '',
    });

    const response: ApiResponse<ReviewFeedback> = {
      success: true,
      data: feedback,
      message: '标记已保存',
    };
    res.json(response);
  } catch (error) {
    console.error('保存反馈失败', error);
    res.status(500).json({
      success: false,
      error: '保存反馈失败',
    } as ApiResponse<null>);
  }
});

router.get('/student/:studentId', (req, res) => {
  try {
    const { studentId } = req.params;
    const list = db.getReviewFeedbacksByStudent(studentId);
    const response: ApiResponse<ReviewFeedback[]> = {
      success: true,
      data: list,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取反馈列表失败',
    } as ApiResponse<null>);
  }
});

router.get('/class/:classId', (req, res) => {
  try {
    const { classId } = req.params;
    const list = db.getReviewFeedbacksByClass(classId);
    const response: ApiResponse<ReviewFeedback[]> = {
      success: true,
      data: list,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取班级反馈失败',
    } as ApiResponse<null>);
  }
});

router.post('/bulk', (req, res) => {
  try {
    const { targets } = req.body as {
      targets: { type: 'evaluation' | 'achievement'; id: string }[];
    };
    if (!targets || !Array.isArray(targets)) {
      return res.status(400).json({
        success: false,
        error: 'targets 必须是数组',
      } as ApiResponse<null>);
    }
    const list = db.getReviewFeedbacksByTargets(targets);
    const response: ApiResponse<ReviewFeedback[]> = {
      success: true,
      data: list,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '批量获取反馈失败',
    } as ApiResponse<null>);
  }
});

export default router;
