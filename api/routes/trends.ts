import { Router } from 'express';
import { db } from '../services/DatabaseService';
import type {
  ApiResponse,
  TrendData,
  TrendPoint,
  EvaluationDimension,
  TrendGranularity,
} from '../../shared/types';
import { DIMENSIONS } from '../../shared/types';

const router = Router();

const EMPTY_DIM_AVG = (): Record<EvaluationDimension, number> => ({
  moral: 0,
  intellectual: 0,
  physical: 0,
  aesthetic: 0,
  labor: 0,
  innovation: 0,
});

const EMPTY_DIM_BUCKETS = (): Record<EvaluationDimension, number[]> => ({
  moral: [],
  intellectual: [],
  physical: [],
  aesthetic: [],
  labor: [],
  innovation: [],
});

function formatPeriodKey(date: Date, granularity: TrendGranularity): string {
  const y = date.getFullYear();
  if (granularity === 'semester') {
    const month = date.getMonth() + 1;
    const sem = month <= 1 || month >= 9 ? 1 : 2;
    return `${y}-S${sem}`;
  }
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatPeriodLabel(key: string, granularity: TrendGranularity): string {
  if (granularity === 'semester') {
    const [y, s] = key.split('-');
    return `${y}年${s === 'S1' ? '第一' : '第二'}学期`;
  }
  const [y, m] = key.split('-');
  return `${y}年${parseInt(m, 10)}月`;
}

function getStudentIdsByScope(
  scope: 'school' | 'grade' | 'class',
  scopeId: string
): Set<string> {
  if (scope === 'school') {
    return new Set(db.getStudents().map(s => s.id));
  }
  if (scope === 'class') {
    return new Set(db.getStudentsByClass(scopeId).map(s => s.id));
  }
  const classIds = db.getClassesByGrade(scopeId).map(c => c.id);
  const ids = new Set<string>();
  classIds.forEach(cid => {
    db.getStudentsByClass(cid).forEach(s => ids.add(s.id));
  });
  return ids;
}

function getScopeName(
  scope: 'school' | 'grade' | 'class',
  scopeId: string
): string {
  if (scope === 'school') return '全校';
  if (scope === 'class') {
    const cls = db.getClassById(scopeId);
    return cls?.name || scopeId;
  }
  const classes = db.getClassesByGrade(scopeId);
  return classes[0]?.gradeName || scopeId;
}

function buildTrendData(
  granularity: TrendGranularity,
  scope: 'school' | 'grade' | 'class',
  scopeId: string
): TrendData {
  const studentIds = getStudentIdsByScope(scope, scopeId);
  const scopeName = getScopeName(scope, scopeId);

  const evals = db
    .getEvaluations()
    .filter(e => studentIds.has(e.studentId));
  const achs = db
    .getAchievements()
    .filter(a => a.status === 'approved' && studentIds.has(a.studentId));

  const periodMap = new Map<
    string,
    {
      dimScores: Record<EvaluationDimension, number[]>;
      evalCount: number;
      achCount: number;
    }
  >();

  evals.forEach(e => {
    const d = new Date(e.createdAt);
    if (isNaN(d.getTime())) return;
    const key = formatPeriodKey(d, granularity);
    if (!periodMap.has(key)) {
      periodMap.set(key, {
        dimScores: EMPTY_DIM_BUCKETS(),
        evalCount: 0,
        achCount: 0,
      });
    }
    const bucket = periodMap.get(key)!;
    bucket.evalCount++;
    const arr = bucket.dimScores[e.dimension];
    if (arr.length === 0) {
      bucket.dimScores[e.dimension] = [e.score];
    } else {
      arr.push(e.score);
    }
  });

  achs.forEach(a => {
    const d = new Date(a.createdAt);
    if (isNaN(d.getTime())) return;
    const key = formatPeriodKey(d, granularity);
    if (!periodMap.has(key)) {
      periodMap.set(key, {
        dimScores: EMPTY_DIM_BUCKETS(),
        evalCount: 0,
        achCount: 0,
      });
    }
    const bucket = periodMap.get(key)!;
    bucket.achCount++;
  });

  const periodKeys = Array.from(periodMap.keys()).sort();
  if (periodKeys.length === 0) {
    const today = new Date();
    const k = formatPeriodKey(today, granularity);
    periodKeys.push(k);
    periodMap.set(k, {
      dimScores: EMPTY_DIM_BUCKETS(),
      evalCount: 0,
      achCount: 0,
    });
  }

  const points: TrendPoint[] = periodKeys.map(key => {
    const bucket = periodMap.get(key)!;
    const dimensionAverages = { ...EMPTY_DIM_AVG() };
    let totalSum = 0;
    let totalCount = 0;
    DIMENSIONS.forEach(dim => {
      const arr = bucket.dimScores[dim.key];
      if (arr && arr.length > 0) {
        const avg = Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;
        dimensionAverages[dim.key] = avg;
        totalSum += arr.reduce((a, b) => a + b, 0);
        totalCount += arr.length;
      }
    });
    const overallAverage =
      totalCount > 0 ? Math.round((totalSum / totalCount) * 10) / 10 : 0;
    return {
      period: key,
      periodLabel: formatPeriodLabel(key, granularity),
      dimensionAverages,
      overallAverage,
      evaluationCount: bucket.evalCount,
      achievementCount: bucket.achCount,
    };
  });

  return {
    granularity,
    scope,
    scopeId,
    scopeName,
    points,
  };
}

router.get('/', (req, res) => {
  try {
    const granularity = (req.query.granularity as TrendGranularity) || 'month';
    const scope = (req.query.scope as 'school' | 'grade' | 'class') || 'school';
    const scopeId = (req.query.scopeId as string) || '';

    if (!['month', 'semester'].includes(granularity)) {
      return res.status(400).json({
        success: false,
        error: 'granularity 必须是 month 或 semester',
      } as ApiResponse<null>);
    }
    if (!['school', 'grade', 'class'].includes(scope)) {
      return res.status(400).json({
        success: false,
        error: 'scope 必须是 school/grade/class',
      } as ApiResponse<null>);
    }
    if (scope !== 'school' && !scopeId) {
      return res.status(400).json({
        success: false,
        error: 'scope 不为 school 时必须传 scopeId',
      } as ApiResponse<null>);
    }

    const data = buildTrendData(granularity, scope, scopeId);
    const response: ApiResponse<TrendData> = {
      success: true,
      data,
    };
    res.json(response);
  } catch (error) {
    console.error('获取趋势数据失败', error);
    res.status(500).json({
      success: false,
      error: '获取趋势数据失败',
    } as ApiResponse<null>);
  }
});

export default router;
