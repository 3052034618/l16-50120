import { db } from './DatabaseService';
import {
  DIMENSIONS,
  type EvaluationDimension,
  type ComprehensiveReport,
  type ClassStats,
  type GradeStats,
  type TalentStudent,
} from '../../shared/types';

function getScoreLevel(score: number): string {
  if (score >= 90) return '优秀';
  if (score >= 80) return '良好';
  if (score >= 70) return '中等';
  if (score >= 60) return '及格';
  return '待提高';
}

class ReportService {
  generateStudentReport(studentId: string): ComprehensiveReport | null {
    const student = db.getStudentById(studentId);
    if (!student) return null;

    const evaluations = db.getEvaluationsByStudent(studentId);
    const achievements = db
      .getAchievementsByStudent(studentId)
      .filter(a => a.status === 'approved');

    const dimensionScores: Record<EvaluationDimension, { total: number; count: number; bonus: number }> = {
      moral: { total: 0, count: 0, bonus: 0 },
      intellectual: { total: 0, count: 0, bonus: 0 },
      physical: { total: 0, count: 0, bonus: 0 },
      aesthetic: { total: 0, count: 0, bonus: 0 },
      labor: { total: 0, count: 0, bonus: 0 },
      innovation: { total: 0, count: 0, bonus: 0 },
    };

    evaluations.forEach(evalItem => {
      dimensionScores[evalItem.dimension].total += evalItem.score;
      dimensionScores[evalItem.dimension].count += 1;
    });

    achievements.forEach(achievement => {
      if (achievement.dimension && achievement.scoreBonus) {
        dimensionScores[achievement.dimension].bonus += achievement.scoreBonus;
      }
    });

    const dimensions = DIMENSIONS.map(dim => {
      const data = dimensionScores[dim.key];
      const baseScore = data.count > 0 ? data.total / data.count : 0;
      const finalScore = Math.min(100, baseScore + data.bonus);
      return {
        dimension: dim.key,
        score: Math.round(finalScore * 10) / 10,
        maxScore: 100,
        level: getScoreLevel(finalScore),
        evaluationCount: data.count,
      };
    });

    const totalScore = Math.round(
      (dimensions.reduce((sum, d) => sum + d.score, 0) / dimensions.length) * 10
    ) / 10;

    const teacherComment = this.generateTeacherComment(dimensions, student.gender);

    return {
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      semester: '2024-2025学年第二学期',
      dimensions,
      totalScore,
      overallLevel: getScoreLevel(totalScore),
      teacherComment,
      achievements,
      evaluations,
      generatedAt: new Date().toISOString(),
    };
  }

  private generateTeacherComment(
    dimensions: { dimension: EvaluationDimension; score: number; level: string }[],
    gender: string
  ): string {
    const highDims = dimensions.filter(d => d.score >= 90);
    const lowDims = dimensions.filter(d => d.score < 75);

    let comment = '';
    const pronoun = gender === 'male' ? '他' : '她';

    if (highDims.length > 0) {
      const highNames = highDims
        .map(d => DIMENSIONS.find(x => x.key === d.dimension)?.name)
        .join('、');
      comment += `${pronoun}在${highNames}方面表现突出，`;
    }

    if (lowDims.length > 0) {
      const lowNames = lowDims
        .map(d => DIMENSIONS.find(x => x.key === d.dimension)?.name)
        .join('、');
      comment += `但在${lowNames}方面还有提升空间，希望继续努力。`;
    } else {
      comment += `各方面发展均衡，希望继续保持，争取更大进步。`;
    }

    return comment;
  }

  getClassStats(classId: string): ClassStats | null {
    const classInfo = db.getClassById(classId);
    if (!classInfo) return null;

    const students = db.getStudentsByClass(classId);
    const studentCount = students.length;

    const averageScores: Record<EvaluationDimension, number> = {
      moral: 0,
      intellectual: 0,
      physical: 0,
      aesthetic: 0,
      labor: 0,
      innovation: 0,
    };

    const distribution = {
      excellent: 0,
      good: 0,
      average: 0,
      needsImprovement: 0,
    };

    let validStudents = 0;

    students.forEach(student => {
      const report = this.generateStudentReport(student.id);
      if (report) {
        validStudents++;
        report.dimensions.forEach(d => {
          averageScores[d.dimension] += d.score;
        });

        if (report.totalScore >= 90) distribution.excellent++;
        else if (report.totalScore >= 80) distribution.good++;
        else if (report.totalScore >= 70) distribution.average++;
        else distribution.needsImprovement++;
      }
    });

    if (validStudents > 0) {
      (Object.keys(averageScores) as EvaluationDimension[]).forEach(key => {
        averageScores[key] = Math.round((averageScores[key] / validStudents) * 10) / 10;
      });
    }

    const overallAverage =
      Math.round(
        (Object.values(averageScores).reduce((a, b) => a + b, 0) / 6) * 10
      ) / 10;

    return {
      classId: classInfo.id,
      className: classInfo.name,
      studentCount,
      averageScores,
      overallAverage,
      distribution,
    };
  }

  getGradeStats(gradeId: string): GradeStats | null {
    const classes = db.getClassesByGrade(gradeId);
    if (classes.length === 0) return null;

    const allStudents = classes.flatMap(c => db.getStudentsByClass(c.id));
    const studentCount = allStudents.length;

    const averageScores: Record<EvaluationDimension, number> = {
      moral: 0,
      intellectual: 0,
      physical: 0,
      aesthetic: 0,
      labor: 0,
      innovation: 0,
    };

    let validStudents = 0;

    allStudents.forEach(student => {
      const report = this.generateStudentReport(student.id);
      if (report) {
        validStudents++;
        report.dimensions.forEach(d => {
          averageScores[d.dimension] += d.score;
        });
      }
    });

    if (validStudents > 0) {
      (Object.keys(averageScores) as EvaluationDimension[]).forEach(key => {
        averageScores[key] = Math.round((averageScores[key] / validStudents) * 10) / 10;
      });
    }

    const overallAverage =
      Math.round(
        (Object.values(averageScores).reduce((a, b) => a + b, 0) / 6) * 10
      ) / 10;

    return {
      gradeId,
      gradeName: classes[0].gradeName,
      classCount: classes.length,
      studentCount,
      averageScores,
      overallAverage,
    };
  }

  getTalentStudents(gradeId?: string): TalentStudent[] {
    let students = db.getStudents();
    if (gradeId) {
      students = students.filter(s => s.gradeId === gradeId);
    }

    const talents: TalentStudent[] = [];

    students.forEach(student => {
      const report = this.generateStudentReport(student.id);
      if (!report) return;

      const talentDimensions = report.dimensions
        .filter(d => d.score >= 90)
        .map(d => d.dimension);

      if (talentDimensions.length >= 1) {
        const highlights: string[] = [];
        talentDimensions.forEach(dim => {
          const dimInfo = DIMENSIONS.find(d => d.key === dim);
          if (dimInfo) {
            const dimScore = report.dimensions.find(d => d.dimension === dim)?.score || 0;
            highlights.push(`${dimInfo.name}${dimScore}分`);
          }
        });

        const approvedAchievements = report.achievements.filter(a => a.status === 'approved');
        approvedAchievements.slice(0, 2).forEach(a => {
          highlights.push(a.title);
        });

        talents.push({
          studentId: student.id,
          studentName: student.name,
          className: student.className,
          talentDimensions,
          highlights,
          score: report.totalScore,
        });
      }
    });

    return talents.sort((a, b) => b.score - a.score);
  }

  getAdminStats() {
    const allStudents = db.getStudents();
    const allClasses = db.getClasses();
    const allTeachers = db.getTeachers();

    const dimensionStats: Record<EvaluationDimension, { avg: number; max: number; min: number }> = {
      moral: { avg: 0, max: 0, min: 100 },
      intellectual: { avg: 0, max: 0, min: 100 },
      physical: { avg: 0, max: 0, min: 100 },
      aesthetic: { avg: 0, max: 0, min: 100 },
      labor: { avg: 0, max: 0, min: 100 },
      innovation: { avg: 0, max: 0, min: 100 },
    };

    let validReports = 0;
    const studentReports: Array<{
      studentId: string;
      studentName: string;
      className: string;
      totalScore: number;
      dimensions: { dimension: EvaluationDimension; score: number }[];
    }> = [];

    allStudents.forEach(student => {
      const report = this.generateStudentReport(student.id);
      if (report) {
        validReports++;
        report.dimensions.forEach(d => {
          dimensionStats[d.dimension].avg += d.score;
          if (d.score > dimensionStats[d.dimension].max) {
            dimensionStats[d.dimension].max = d.score;
          }
          if (d.score < dimensionStats[d.dimension].min) {
            dimensionStats[d.dimension].min = d.score;
          }
        });
        studentReports.push({
          studentId: report.studentId,
          studentName: report.studentName,
          className: report.className,
          totalScore: report.totalScore,
          dimensions: report.dimensions.map(d => ({
            dimension: d.dimension,
            score: d.score,
          })),
        });
      }
    });

    if (validReports > 0) {
      (Object.keys(dimensionStats) as EvaluationDimension[]).forEach(key => {
        dimensionStats[key].avg = Math.round((dimensionStats[key].avg / validReports) * 10) / 10;
      });
    }

    const talents = this.getTalentStudents();

    const talentsByDimension: Record<EvaluationDimension, number> = {
      moral: 0,
      intellectual: 0,
      physical: 0,
      aesthetic: 0,
      labor: 0,
      innovation: 0,
    };
    talents.forEach(t => {
      t.talentDimensions.forEach(dim => {
        talentsByDimension[dim] = (talentsByDimension[dim] || 0) + 1;
      });
    });

    const topStudents = studentReports
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, 10)
      .map(s => ({
        studentId: s.studentId,
        name: s.studentName,
        className: s.className,
        score: s.totalScore,
      }));

    const classStatsList = allClasses.map(cls => {
      const stats = this.getClassStats(cls.id);
      return {
        classId: cls.id,
        className: cls.name,
        gradeId: cls.gradeId,
        gradeName: cls.gradeName,
        studentCount: stats?.studentCount || 0,
        overallAverage: stats?.overallAverage || 0,
        averageScores: stats?.averageScores || {
          moral: 0,
          intellectual: 0,
          physical: 0,
          aesthetic: 0,
          labor: 0,
          innovation: 0,
        },
        distribution: stats?.distribution || {
          excellent: 0,
          good: 0,
          average: 0,
          needsImprovement: 0,
        },
      };
    });

    const gradeDistribution: { grade: string; gradeId: string; count: number; avgScore: number }[] = [];
    const gradeMap = new Map<string, { total: number; count: number }>();

    allStudents.forEach(student => {
      const report = this.generateStudentReport(student.id);
      if (report) {
        const key = student.gradeId;
        const existing = gradeMap.get(key) || { total: 0, count: 0 };
        existing.total += report.totalScore;
        existing.count += 1;
        gradeMap.set(key, existing);
      }
    });

    gradeMap.forEach((value, key) => {
      const student = allStudents.find(s => s.gradeId === key);
      if (student) {
        gradeDistribution.push({
          grade: student.className.replace(/\(.*/, ''),
          gradeId: key,
          count: value.count,
          avgScore: Math.round((value.total / value.count) * 10) / 10,
        });
      }
    });

    return {
      totalStudents: allStudents.length,
      totalTeachers: allTeachers.length,
      totalClasses: allClasses.length,
      totalEvaluations: db.getEvaluations().length,
      totalAchievements: db.getAchievements().filter(a => a.status === 'approved').length,
      pendingAchievements: db.getAchievements().filter(a => a.status === 'pending').length,
      dimensionStats,
      talentCount: talents.length,
      talentsByDimension,
      gradeDistribution,
      topStudents,
      classStats: classStatsList,
    };
  }
}

export const reportService = new ReportService();
