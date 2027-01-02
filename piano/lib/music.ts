import { parsePitch } from './notation.js';

export type NoteNames = 'letter' | 'solfege';

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SOLFEGE: Record<string, string> = { C: 'Đô', D: 'Rê', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };

export const midiOf = (name: string) => parsePitch(name).midi;
export const isBlack = (midi: number) => [1, 3, 6, 8, 10].includes(midi % 12);
export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const nameOf = (midi: number) => `${SHARP_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;

/** 'F#4' → 'F♯4' hoặc 'Fa thăng 4' */
export function noteLabel(name: string, names: NoteNames, withOctave = true) {
  const { letter, acc, octave } = parsePitch(name);
  const number = withOctave ? String(octave) : '';
  if (names === 'letter') return `${letter}${acc === 1 ? '♯' : acc === -1 ? '♭' : ''}${number}`;
  return [SOLFEGE[letter], acc === 1 ? 'thăng' : acc === -1 ? 'giáng' : '', number].filter(Boolean).join(' ');
}

/** Nhãn ngắn trên phím trắng */
export const keyLabel = (midi: number, names: NoteNames) => {
  const letter = SHARP_NAMES[midi % 12];
  return names === 'letter' ? letter : (SOLFEGE[letter] ?? '');
};

/** Hóa biểu: số dương là số dấu thăng, số âm là số dấu giáng */
const SHARPS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
export function keyAccidental(letter: string, keySig: number): -1 | 0 | 1 {
  if (keySig > 0) return SHARPS.slice(0, keySig).includes(letter) ? 1 : 0;
  if (keySig < 0) return SHARPS.slice(keySig).includes(letter) ? -1 : 0;
  return 0;
}
