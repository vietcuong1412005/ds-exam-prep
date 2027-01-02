import { useSyncExternalStore } from 'react';
import { allTasks, findLesson, lessons, patterns, stages } from './course';

/** Mọi khóa localStorage của phân hệ này bắt đầu bằng guitar_, không đụng tới các môn khác. */

export const MIN_BPM = 40;
export const MAX_BPM = 160;

export interface LessonProgress {
  /** Các bước đã làm xong, đếm từ 0 */
  steps: number[];
  done?: boolean;
}
export interface TaskRecord {
  done: boolean;
  /** BPM đạt được khi tập với đàn thật */
  bpm?: number;
}
export interface EarRecord {
  ok: number;
  miss: number;
}
export interface Settings {
  /** Nhãn trên cần đàn: bậc 1, 3, 5 hay tên nốt */
  label: 'degree' | 'note';
  volume: number;
}

type Dict<T> = Record<string, T>;
const isObject = (value: unknown): value is Dict<unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const number = (value: unknown, min: number, max: number) => (typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined);
const bpm = (value: unknown) => {
  const result = number(value, MIN_BPM, MAX_BPM);
  return result === undefined ? undefined : Math.round(result);
};

/** Lọc từng mục, bỏ mục hỏng thay vì bỏ cả file */
function dict<T>(read: (value: unknown, key: string) => T | null | undefined) {
  return (raw: unknown): Dict<T> => {
    if (!isObject(raw)) return {};
    const result: Dict<T> = {};
    for (const [key, value] of Object.entries(raw)) {
      const item = read(value, key);
      if (item !== null && item !== undefined) result[key] = item;
    }
    return result;
  };
}

function createStore<T>(key: `guitar_${string}`, parse: (raw: unknown) => T) {
  const read = () => {
    try {
      return parse(JSON.parse(localStorage.getItem(key) ?? 'null'));
    } catch {
      return parse(null);
    }
  };
  let value = read();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return;
    value = read();
    notify();
  });
  return {
    key,
    parse,
    get: () => value,
    set(next: T | ((prev: T) => T)) {
      value = typeof next === 'function' ? (next as (prev: T) => T)(value) : next;
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Bộ nhớ trình duyệt đầy thì vẫn giữ được trong phiên này
      }
      notify();
    },
    reset() {
      localStorage.removeItem(key);
      value = parse(null);
      notify();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
export type Store<T> = ReturnType<typeof createStore<T>>;

export const progressStore = createStore<Dict<LessonProgress>>(
  'guitar_path',
  dict((v, id) => {
    const lesson = findLesson(id);
    if (!lesson || !isObject(v)) return null;
    const done = v.steps;
    return { steps: Array.isArray(done) ? lesson.steps.flatMap((_, i) => (done.includes(i) ? [i] : [])) : [], ...(v.done === true ? { done: true } : {}) };
  })
);
/** Checklist tập với đàn */
export const taskStore = createStore<Dict<TaskRecord>>(
  'guitar_tasks',
  dict((v, id) => {
    if (!isObject(v) || !allTasks.some((task) => task.id === id)) return null;
    const reached = bpm(v.bpm);
    return { done: v.done === true, ...(reached ? { bpm: reached } : {}) };
  })
);
/** id chặng → ghi chú cá nhân */
export const notesStore = createStore<Dict<string>>(
  'guitar_notes',
  dict((v, id) => (typeof v === 'string' && v && stages.some((stage) => stage.id === id) ? v.slice(0, 20000) : null))
);
/** id mẫu rải → BPM cao nhất đã tập sạch */
export const patternStore = createStore<Dict<number>>(
  'guitar_patterns',
  dict((v, id) => (patterns.some((pattern) => pattern.id === id) ? bpm(v) : null))
);
/** id câu hỏi → lần trả lời gần nhất đúng hay sai */
export const quizStore = createStore<Dict<boolean>>('guitar_quiz', dict((v) => (typeof v === 'boolean' ? v : null)));
/** quãng hoặc hợp âm → số lần nghe đúng, sai */
export const earStore = createStore<Dict<EarRecord>>(
  'guitar_ear',
  dict((v) => (isObject(v) ? { ok: number(v.ok, 0, 1e6) ?? 0, miss: number(v.miss, 0, 1e6) ?? 0 } : null))
);
export const settingsStore = createStore<Settings>('guitar_settings', (raw) => {
  const v = isObject(raw) ? raw : {};
  return { label: v.label === 'note' ? 'note' : 'degree', volume: number(v.volume, 0, 1) ?? 0.8 };
});
export const lastLessonStore = createStore<string>('guitar_last_lesson', (raw) => (typeof raw === 'string' && findLesson(raw) ? raw : ''));

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get);
}

export const updateSettings = (patch: Partial<Settings>) => settingsStore.set((prev) => ({ ...prev, ...patch }));
export const updateTask = (id: string, patch: Partial<TaskRecord>) => taskStore.set((all) => ({ ...all, [id]: { ...(all[id] ?? { done: false }), ...patch } }));
export const completeLesson = (id: string) => progressStore.set((all) => ({ ...all, [id]: { ...(all[id] ?? { steps: [] }), done: true } }));

export function finishStep(id: string, step: number) {
  const now = progressStore.get()[id] ?? { steps: [] };
  if (!now.steps.includes(step)) progressStore.set((all) => ({ ...all, [id]: { ...now, steps: [...now.steps, step].sort((a, b) => a - b) } }));
}
export function countEar(item: string, ok: boolean) {
  earStore.set((all) => {
    const now = all[item] ?? { ok: 0, miss: 0 };
    return { ...all, [item]: ok ? { ...now, ok: now.ok + 1 } : { ...now, miss: now.miss + 1 } };
  });
}

export const countDone = (progress: Dict<LessonProgress>, list = lessons) => list.filter((lesson) => progress[lesson.id]?.done).length;

/** Bài nên mở tiếp: bài đang học dở, hoặc bài chưa xong đầu tiên sau nó */
export function nextLesson(progress: Dict<LessonProgress>, lastId: string) {
  const last = findLesson(lastId);
  if (last && !progress[last.id]?.done) return last;
  const after = last ? lessons.slice(lessons.indexOf(last) + 1) : lessons;
  return after.find((lesson) => !progress[lesson.id]?.done) ?? lessons.find((lesson) => !progress[lesson.id]?.done);
}

// Sao lưu

const STORES = [progressStore, taskStore, notesStore, patternStore, quizStore, earStore, settingsStore, lastLessonStore] as Store<unknown>[];
const APP = 'study-hub-guitar';

export function exportData(): string {
  return JSON.stringify({ app: APP, version: 1, exportedAt: new Date().toISOString(), data: Object.fromEntries(STORES.map((store) => [store.key, store.get()])) }, null, 2);
}

export interface Backup {
  exportedAt: string;
  lessonCount: number;
  taskCount: number;
  apply: () => void;
}

/** Đọc file sao lưu; ném lỗi tiếng Việt nếu không phải file của phân hệ này */
export function readBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('File này không phải JSON hợp lệ.');
  }
  if (!isObject(raw) || raw.app !== APP || !isObject(raw.data)) throw new Error('File này không phải bản sao lưu của phần Guitar.');
  const data = raw.data;
  return {
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    lessonCount: countDone(progressStore.parse(data[progressStore.key])),
    taskCount: Object.values(taskStore.parse(data[taskStore.key])).filter((task) => task.done).length,
    apply: () => {
      for (const store of STORES) if (store.key in data) store.set(store.parse(data[store.key]));
    },
  };
}

export function resetAll() {
  for (const store of STORES) if (store !== (settingsStore as Store<unknown>)) store.reset();
}
