import { useSyncExternalStore } from 'react';
import { findLesson, lessons } from './course';
import type { NoteNames } from './music';

/** Mọi khóa localStorage của phân hệ này bắt đầu bằng piano_, không đụng tới các môn khác. */

export interface LessonProgress {
  /** Các bước đã làm xong, đếm từ 0 */
  steps: number[];
  done?: boolean;
  note?: string;
}
export interface DrillRecord {
  /** Số lần đánh trọn bài không sai, tính liên tiếp tới lần gần nhất */
  streak: number;
  /** Độ chính xác cao nhất, 0–100 */
  best: number;
  bpm?: number;
}
export interface ReadingRecord {
  ok: number;
  miss: number;
  /** Tổng thời gian phản xạ của các lần đúng ngay, mili giây */
  ms: number;
}
export interface RhythmRecord {
  best: number;
  bpm: number;
}
export interface Settings {
  noteNames: NoteNames;
  keyLabels: boolean;
  /** Ghi phím máy tính tương ứng lên đàn ảo */
  computerKeys: boolean;
  volume: number;
  /** Phát tiếng khi bấm đàn MIDI; tắt nếu đàn thật tự kêu */
  midiSound: boolean;
  /** Bù trễ khi gõ tiết tấu, mili giây; loa Bluetooth thường trễ 100–250 ms */
  latency: number;
  /** Cách hiện bài luyện ngón: nốt rơi xuống phím hay bản nhạc */
  view: 'fall' | 'score';
}

type Dict<T> = Record<string, T>;
const isObject = (value: unknown): value is Dict<unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const number = (value: unknown, min: number, max: number) => (typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined);

/** Lọc từng mục, bỏ mục hỏng thay vì bỏ cả file */
function dict<T>(read: (value: Dict<unknown>, key: string) => T | null) {
  return (raw: unknown): Dict<T> => {
    if (!isObject(raw)) return {};
    const result: Dict<T> = {};
    for (const [key, value] of Object.entries(raw)) {
      const item = isObject(value) ? read(value, key) : null;
      if (item) result[key] = item;
    }
    return result;
  };
}

function createStore<T>(key: string, parse: (raw: unknown) => T) {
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
  'piano_path',
  dict((v, id) => {
    const lesson = findLesson(id);
    if (!lesson) return null;
    const item: LessonProgress = { steps: Array.isArray(v.steps) ? lesson.steps.flatMap((_, i) => ((v.steps as unknown[]).includes(i) ? [i] : [])) : [] };
    if (v.done === true) item.done = true;
    if (typeof v.note === 'string' && v.note) item.note = v.note.slice(0, 5000);
    return item;
  })
);
export const drillStore = createStore<Dict<DrillRecord>>(
  'piano_drills',
  dict((v) => {
    const bpm = number(v.bpm, 40, 160);
    return { streak: number(v.streak, 0, 999) ?? 0, best: number(v.best, 0, 100) ?? 0, ...(bpm ? { bpm } : {}) };
  })
);
export const readingStore = createStore<Dict<ReadingRecord>>(
  'piano_reading',
  dict((v) => ({ ok: number(v.ok, 0, 1e6) ?? 0, miss: number(v.miss, 0, 1e6) ?? 0, ms: number(v.ms, 0, 1e10) ?? 0 }))
);
export const rhythmStore = createStore<Dict<RhythmRecord>>(
  'piano_rhythm',
  dict((v) => ({ best: number(v.best, 0, 100) ?? 0, bpm: number(v.bpm, 40, 160) ?? 60 }))
);
/** id câu hỏi → lần trả lời gần nhất đúng hay sai */
export const quizStore = createStore<Dict<boolean>>('piano_quiz', (raw) =>
  isObject(raw) ? Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, boolean] => typeof entry[1] === 'boolean')) : {}
);
export const settingsStore = createStore<Settings>('piano_settings', (raw) => {
  const v = isObject(raw) ? raw : {};
  return {
    noteNames: v.noteNames === 'solfege' ? 'solfege' : 'letter',
    keyLabels: v.keyLabels !== false,
    computerKeys: v.computerKeys === true,
    volume: number(v.volume, 0, 1) ?? 0.8,
    midiSound: v.midiSound !== false,
    latency: number(v.latency, -300, 500) ?? 0,
    view: v.view === 'score' ? 'score' : 'fall',
  };
});
export const lastLessonStore = createStore<string>('piano_last_lesson', (raw) => (typeof raw === 'string' && findLesson(raw) ? raw : ''));

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get);
}

export const updateSettings = (patch: Partial<Settings>) => settingsStore.set((prev) => ({ ...prev, ...patch }));

export function updateProgress(id: string, patch: Partial<LessonProgress>) {
  progressStore.set((all) => ({ ...all, [id]: { ...(all[id] ?? { steps: [] }), ...patch } }));
}
export function finishStep(id: string, step: number) {
  const steps = progressStore.get()[id]?.steps ?? [];
  if (!steps.includes(step)) updateProgress(id, { steps: [...steps, step].sort((a, b) => a - b) });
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

const STORES = [progressStore, drillStore, readingStore, rhythmStore, quizStore, settingsStore, lastLessonStore] as Store<unknown>[];
const APP = 'study-hub-piano';

export function exportData(): string {
  return JSON.stringify({ app: APP, version: 1, exportedAt: new Date().toISOString(), data: Object.fromEntries(STORES.map((store) => [store.key, store.get()])) }, null, 2);
}

export interface Backup {
  exportedAt: string;
  doneCount: number;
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
  if (!isObject(raw) || raw.app !== APP || !isObject(raw.data)) throw new Error('File này không phải bản sao lưu của phần Piano.');
  const data = raw.data;
  return {
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    doneCount: countDone(progressStore.parse(data[progressStore.key])),
    apply: () => {
      for (const store of STORES) if (store.key in data) store.set(store.parse(data[store.key]));
    },
  };
}

export function resetAll() {
  for (const store of STORES) if (store !== (settingsStore as Store<unknown>)) store.reset();
  // Khóa của bản đầu tiên, khi tiến độ còn tính theo video
  localStorage.removeItem('piano_progress');
}
