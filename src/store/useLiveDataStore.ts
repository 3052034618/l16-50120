import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Evaluation, Achievement } from '../../shared/types';

interface LiveDataState {
  pendingEvaluations: Record<string, Evaluation[]>;
  pendingAchievements: Record<string, Achievement[]>;
  lastUpdatedAt: number;
  addEvaluation: (studentId: string, evaluation: Evaluation) => void;
  addAchievement: (studentId: string, achievement: Achievement) => void;
  getStudentEvaluations: (studentId: string) => Evaluation[];
  getStudentAchievements: (studentId: string) => Achievement[];
  clearStudentCache: (studentId: string) => void;
  clearAll: () => void;
}

export const useLiveDataStore = create<LiveDataState>()(
  persist(
    (set, get) => ({
      pendingEvaluations: {},
      pendingAchievements: {},
      lastUpdatedAt: 0,

      addEvaluation: (studentId, evaluation) => {
        const current = get().pendingEvaluations[studentId] || [];
        const alreadyExists = current.some(e => e.id === evaluation.id);
        if (alreadyExists) return;
        set({
          pendingEvaluations: {
            ...get().pendingEvaluations,
            [studentId]: [evaluation, ...current],
          },
          lastUpdatedAt: Date.now(),
        });
      },

      addAchievement: (studentId, achievement) => {
        const current = get().pendingAchievements[studentId] || [];
        const alreadyExists = current.some(a => a.id === achievement.id);
        if (alreadyExists) return;
        set({
          pendingAchievements: {
            ...get().pendingAchievements,
            [studentId]: [achievement, ...current],
          },
          lastUpdatedAt: Date.now(),
        });
      },

      getStudentEvaluations: (studentId) => {
        return get().pendingEvaluations[studentId] || [];
      },

      getStudentAchievements: (studentId) => {
        return get().pendingAchievements[studentId] || [];
      },

      clearStudentCache: (studentId) => {
        const { [studentId]: _, ...restEvals } = get().pendingEvaluations;
        const { [studentId]: __, ...restAch } = get().pendingAchievements;
        set({
          pendingEvaluations: restEvals,
          pendingAchievements: restAch,
        });
      },

      clearAll: () => {
        set({
          pendingEvaluations: {},
          pendingAchievements: {},
          lastUpdatedAt: 0,
        });
      },
    }),
    {
      name: 'livedata-storage',
      partialize: (state) => ({
        pendingEvaluations: state.pendingEvaluations,
        pendingAchievements: state.pendingAchievements,
        lastUpdatedAt: state.lastUpdatedAt,
      }),
    }
  )
);

export function mergeEvaluations(
  backendEvals: Evaluation[],
  liveEvals: Evaluation[]
): Evaluation[] {
  const seen = new Set<string>();
  const merged: Evaluation[] = [];
  [...liveEvals, ...backendEvals].forEach((e) => {
    if (!seen.has(e.id)) {
      seen.add(e.id);
      merged.push(e);
    }
  });
  return merged.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function mergeAchievements(
  backendAch: Achievement[],
  liveAch: Achievement[]
): Achievement[] {
  const approvedLive = liveAch.filter(a => a.status === 'approved');
  const seen = new Set<string>();
  const merged: Achievement[] = [];
  [...approvedLive, ...backendAch].forEach((a) => {
    if (!seen.has(a.id)) {
      seen.add(a.id);
      merged.push(a);
    }
  });
  return merged.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
