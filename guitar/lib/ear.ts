import { audio, playNote, strum } from './audio';
import { COMMON, midisOf, voicing } from './theory.js';
import type { EarRecord } from './storage';

export type Direction = 'up' | 'down' | 'together';
export interface EarItem {
  /** Thống kê lưu theo id, không đổi */
  id: string;
  label: string;
  /** Quãng: số nửa cung */
  semis?: number;
  /** Hợp âm: loại trong QUALITIES */
  quality?: string;
}

const INTERVALS = ['Quãng 2 thứ', 'Quãng 2 trưởng', 'Quãng 3 thứ', 'Quãng 3 trưởng', 'Quãng 4 đúng', 'Ba cung (tritone)', 'Quãng 5 đúng', 'Quãng 6 thứ', 'Quãng 6 trưởng', 'Quãng 7 thứ', 'Quãng 7 trưởng', 'Quãng 8'];
const CHORDS: [string, string][] = [
  ['', 'Trưởng'],
  ['m', 'Thứ'],
  ['dim', 'Giảm (°)'],
  ['aug', 'Tăng (+)'],
  ['sus4', 'Sus4'],
  ['7', 'Bảy (7)'],
  ['maj7', 'Trưởng bảy (maj7)'],
  ['m7', 'Thứ bảy (m7)'],
  ['m7b5', 'Nửa giảm (m7♭5)'],
  ['dim7', 'Giảm bảy (°7)'],
];
export const intervals: EarItem[] = INTERVALS.map((label, i) => ({ id: `i${i + 1}`, label, semis: i + 1 }));
export const chordKinds: EarItem[] = CHORDS.map(([quality, label]) => ({ id: `c${quality || 'maj'}`, label, quality }));
export const earItems = [...intervals, ...chordKinds];
export const findEar = (id: string) => earItems.find((item) => item.id === id)!;

/** Câu đang hỏi: loại âm và nốt gốc */
export interface EarTask {
  item: EarItem;
  /** Quãng: cao độ MIDI của nốt thấp. Hợp âm: vị trí trong COMMON */
  root: number;
}

export function makeTask(items: EarItem[], records: Record<string, EarRecord>, before?: EarTask): EarTask {
  // Âm nào hay nghe sai thì gặp nhiều hơn
  const weights = items.map(({ id }) => {
    const { ok = 0, miss = 0 } = records[id] ?? {};
    return 1 + (3 * miss) / Math.max(1, ok + miss);
  });
  let left = Math.random() * weights.reduce((a, b) => a + b, 0);
  const item = items[Math.max(0, weights.findIndex((weight) => (left -= weight) <= 0))];
  const random = () => (item.semis ? 48 + Math.floor(Math.random() * 12) : Math.floor(Math.random() * 12));
  let root = random();
  while (before?.root === root) root = random();
  return { item, root };
}

export const chordOf = ({ item, root }: EarTask) => COMMON[root] + item.quality;

export function playTask(task: EarTask, direction: Direction, delay = 0) {
  const now = audio().currentTime + delay + 0.05;
  const { item, root } = task;
  if (item.semis) {
    const pair = direction === 'down' ? [root + item.semis, root] : [root, root + item.semis];
    if (direction !== 'together') pair.forEach((midi, i) => playNote(midi, now + i * 0.7, i ? 1.6 : 0.65));
    // Nghe lần lượt xong thì vang cùng lúc, tai dễ so hơn
    const at = direction === 'together' ? now : now + 1.7;
    for (const midi of pair) playNote(midi, at, 1.8, 0.6);
    return;
  }
  const shape = voicing(chordOf(task));
  midisOf(shape).forEach((midi, i) => playNote(midi, now + i * 0.16, 1.1, 0.6));
  strum(shape, now + 1.3, { spread: 0.02, duration: 2.2 });
}
