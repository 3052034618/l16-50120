import { Router } from 'express';
import { db } from '../services/DatabaseService';
import type { ApiResponse, Achievement } from '../../shared/types';

const router = Router();

router.get('/student/:studentId', (req, res) => {
  try {
    const { studentId } = req.params;
    const achievements = db.getAchievementsByStudent(studentId);

    const response: ApiResponse<Achievement[]> = {
      success: true,
      data: achievements,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取成长事迹失败',
    } as ApiResponse<null>);
  }
});

router.get('/pending', (_req, res) => {
  try {
    const achievements = db.getPendingAchievements();

    const response: ApiResponse<Achievement[]> = {
      success: true,
      data: achievements,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取待审核事迹失败',
    } as ApiResponse<null>);
  }
});

router.get('/', (_req, res) => {
  try {
    const achievements = db.getAchievements();

    const response: ApiResponse<Achievement[]> = {
      success: true,
      data: achievements,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取事迹列表失败',
    } as ApiResponse<null>);
  }
});

router.post('/', (req, res) => {
  try {
    const { studentId, studentName, type, title, description, dimension, scoreBonus, evidenceUrl } = req.body;

    if (!studentId || !type || !title || !description) {
      return res.status(400).json({
        success: false,
        error: '缺少必要参数',
      } as ApiResponse<null>);
    }

    const achievement = db.addAchievement({
      studentId,
      studentName,
      type,
      title,
      description,
      dimension,
      scoreBonus,
      evidenceUrl,
    });

    const response: ApiResponse<Achievement> = {
      success: true,
      data: achievement,
      message: '事迹提交成功，等待老师审核',
    };
    res.status(201).json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '提交事迹失败',
    } as ApiResponse<null>);
  }
});

router.put('/:id/review', (req, res) => {
  try {
    const { id } = req.params;
    const { status, reviewerId, reviewerName, reviewRemark, scoreBonus } = req.body;

    if (!status || !reviewerId || !reviewerName) {
      return res.status(400).json({
        success: false,
        error: '缺少必要参数',
      } as ApiResponse<null>);
    }

    if (status !== 'approved' && status !== 'rejected') {
      return res.status(400).json({
        success: false,
        error: '无效的审核状态',
      } as ApiResponse<null>);
    }

    const achievement = db.reviewAchievement(id, status, reviewerId, reviewerName, reviewRemark, scoreBonus);

    if (!achievement) {
      return res.status(404).json({
        success: false,
        error: '事迹不存在',
      } as ApiResponse<null>);
    }

    const response: ApiResponse<Achievement> = {
      success: true,
      data: achievement,
      message: status === 'approved' ? '审核通过' : '已驳回',
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '审核失败',
    } as ApiResponse<null>);
  }
});

export default router;
