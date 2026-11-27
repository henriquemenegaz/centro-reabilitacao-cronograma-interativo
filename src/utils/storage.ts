import type { ProjectState } from '../types/model';
import { INITIAL_PROJECT_STATE } from '../data/seedData';

const STORAGE_KEY = 'projecao_fapdf_8072_state_v1';

export function cloneState<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export function loadSavedState(): ProjectState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneState(INITIAL_PROJECT_STATE);
    const parsed = JSON.parse(raw) as Partial<ProjectState>;
    if (!parsed || !parsed.params || !Array.isArray(parsed.bolsas) || !Array.isArray(parsed.rubricas)) {
      return cloneState(INITIAL_PROJECT_STATE);
    }
    return {
      ...cloneState(INITIAL_PROJECT_STATE),
      ...parsed,
      meta: { ...INITIAL_PROJECT_STATE.meta, ...(parsed.meta ?? {}) },
      params: { ...INITIAL_PROJECT_STATE.params, ...(parsed.params ?? {}) },
      historical: { ...INITIAL_PROJECT_STATE.historical, ...(parsed.historical ?? {}) },
    };
  } catch {
    return cloneState(INITIAL_PROJECT_STATE);
  }
}

export function saveState(state: ProjectState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function clearSavedState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function downloadJsonBackup(state: ProjectState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `projecao-fapdf-8072-${stamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
