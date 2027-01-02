export type Degree = string;
/** Sáu ngăn từ dây 6 tới dây 1, null là không gảy */
export type Shape = (number | null)[];
export interface Cell {
  string: number;
  fret: number;
}
export interface ScaleCell extends Cell {
  degree: Degree;
  note: string;
  midi: number;
}
export type Form = 'C' | 'A' | 'G' | 'E' | 'D';
export type ScaleId = 'major' | 'minor' | 'majorPent' | 'minorPent' | 'blues' | 'majorBlues' | 'dorian' | 'mixolydian' | 'lydian' | 'phrygian' | 'locrian';
export type FormQuality = '' | 'm' | '7' | 'maj7' | 'm7';

export const TUNING: number[];
export const STRING_NAMES: string[];
export const LAST_FRET: number;
export const COMMON: string[];
export const DEGREES: Record<Degree, [number, number]>;
export const QUALITIES: Record<string, { degrees: Degree[]; name: string }>;
export const DIATONIC: string[];
export const DIATONIC7: string[];
export const SCALES: Record<ScaleId, { name: string; degrees: Degree[] }>;
export const FORMS: Record<Form, { root: number; rootString: number; shapes: Record<FormQuality, string> }>;
export const FORM_IDS: Form[];

export function midiAt(string: number, fret: number): number;
export function pcAt(string: number, fret: number): number;
export function parseNote(name: string): { letter: number; acc: number; pc: number; midi: number | null; octave: number | null };
export function pcOf(name: string): number;
export function semitones(degree: Degree): number;
export function spell(root: string, degree: Degree): string;
export function pretty(text: string): string;
export function bestRoot(pc: number, degrees: Degree[]): string;
export function parseChord(symbol: string): { root: string; quality: string; bass: string | null; degrees: Degree[]; notes: string[] };
export function chordLabel(symbol: string): string;
export function voicing(symbol: string): Shape;
export function cellsOf(shape: Shape): Cell[];
export function midisOf(shape: Shape): number[];
export function numeralToChord(numeral: string, key: string): string;
export function numeralLabel(numeral: string): string;
export function neckCells(root: string, degrees: Degree[], from?: number, to?: number): ScaleCell[];
export function formOffset(form: Form, root: string): number;
export function formShape(form: Form, quality: FormQuality, offset: number): Shape;
export function scaleBox(form: Form, scale: ScaleId, root: string): ScaleCell[];
export function scaleNamed(degrees: Degree[]): ScaleId | null;
