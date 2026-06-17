import { Router } from 'express';
import { db } from '../services/DatabaseService';
import type { LoginRequest, ApiResponse, LoginResponse } from '../../shared/types';

const router = Router();

router.post('/login', (req, res) => {
  try {
    const { username, password, role } = req.body as LoginRequest;

    const user = db.findUser(username, role);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: '用户名或密码错误',
      } as ApiResponse<null>);
    }

    const token = 'mock-jwt-token-' + user.id + '-' + Date.now();

    const response: ApiResponse<LoginResponse> = {
      success: true,
      data: {
        token,
        user,
      },
    };

    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '登录失败',
    } as ApiResponse<null>);
  }
});

router.get('/profile', (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        error: '未授权访问',
      } as ApiResponse<null>);
    }

    const token = authHeader.replace('Bearer ', '');
    const parts = token.split('-');
    if (parts.length < 4) {
      return res.status(401).json({
        success: false,
        error: '无效的token',
      } as ApiResponse<null>);
    }

    const userId = parts.slice(3, -1).join('-');

    const student = db.getStudentById(userId);
    if (student) {
      return res.json({ success: true, data: student } as ApiResponse<typeof student>);
    }

    const teacher = db.getTeacherById(userId);
    if (teacher) {
      return res.json({ success: true, data: teacher } as ApiResponse<typeof teacher>);
    }

    const parent = db.getParentById(userId);
    if (parent) {
      return res.json({ success: true, data: parent } as ApiResponse<typeof parent>);
    }

    const admin = db.getAdminById(userId);
    if (admin) {
      return res.json({ success: true, data: admin } as ApiResponse<typeof admin>);
    }

    res.status(404).json({
      success: false,
      error: '用户不存在',
    } as ApiResponse<null>);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取用户信息失败',
    } as ApiResponse<null>);
  }
});

export default router;
