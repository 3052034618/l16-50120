import { Router } from 'express';
import { db } from '../services/DatabaseService';
import type { ApiResponse, Student } from '../../shared/types';

const router = Router();

router.get('/', (req, res) => {
  try {
    const { classId, gradeId } = req.query;
    let students: Student[] = db.getStudents();

    if (classId) {
      students = students.filter(s => s.classId === classId);
    }
    if (gradeId) {
      students = students.filter(s => s.gradeId === gradeId);
    }

    const response: ApiResponse<Student[]> = {
      success: true,
      data: students,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取学生列表失败',
    } as ApiResponse<null>);
  }
});

router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const student = db.getStudentById(id);

    if (!student) {
      return res.status(404).json({
        success: false,
        error: '学生不存在',
      } as ApiResponse<null>);
    }

    const response: ApiResponse<Student> = {
      success: true,
      data: student,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取学生信息失败',
    } as ApiResponse<null>);
  }
});

export default router;
