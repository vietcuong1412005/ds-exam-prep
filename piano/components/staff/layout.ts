import { beatsPerMeasure, parsePart, sumBeats, type Hand, type Token } from '../../lib/notation.js';
import { GLYPHS, type GlyphName } from '../../lib/glyphs';
import { keyAccidental } from '../../lib/music';
import type { Clef, Example } from '../../types';

/**
 * Tính vị trí mọi ký hiệu của một đoạn nhạc. Đơn vị là một khe nhạc, dòng trên cùng của khuông có y = 0,
 * dòng dưới cùng y = 4. Phần vẽ nằm ở Score.tsx.
 */

export type StaffKind = Clef | 'rhythm';
/** id của nốt thì ký hiệu đổi màu theo nốt đó */
interface Owned {
  id?: string;
}
export type Shape =
  | ({ type: 'glyph'; name: GlyphName; x: number; y: number; scaleY?: number } & Owned)
  | ({ type: 'line'; x1: number; y1: number; x2: number; y2: number; width: number } & Owned)
  | ({ type: 'dot'; x: number; y: number; r: number } & Owned)
  | ({ type: 'path'; d: string } & Owned)
  | ({ type: 'text'; x: number; y: number; text: string; size: number; tone: 'finger' | 'count' | 'held' | 'tuplet' } & Owned);

export interface System {
  shapes: Shape[];
  width: number;
  top: number;
  bottom: number;
}

const HEAD = GLYPHS.noteBlack.width;
const MIDDLE: Record<StaffKind, number> = { treble: 34, bass: 22, rhythm: 34 };
/** Vị trí dấu hóa trên khuông khóa Sol theo thứ tự xuất hiện; khóa Fa thấp hơn một khe */
const SHARP_Y = [0, 1.5, -0.5, 1, 2.5, 0.5, 2];
const FLAT_Y = [2, 0.5, 2.5, 1, 3, 1.5, 3.5];

interface Head {
  y: number;
  /** Nốt lệch sang bên kia đuôi vì cách nốt cạnh đúng một bậc */
  shift: -1 | 0 | 1;
  acc: GlyphName | null;
}
interface Note {
  token: Token;
  heads: Head[];
  up: boolean;
  /** Đầu đuôi nốt sau khi đã chỉnh theo vạch ngang */
  tip: number;
  x: number;
  beam: Beam | null;
}
interface Beam {
  notes: Note[];
  up: boolean;
  triplet: boolean;
}
interface StaffMeasure {
  notes: Note[];
  beams: Beam[];
}
interface Staff {
  hand: Hand;
  kind: StaffKind;
  measures: StaffMeasure[];
}
interface Column {
  start: number;
  /** Chỗ cho dấu hóa và nốt lệch ở bên trái */
  before: number;
  width: number;
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const gapOf = (beats: number) => Math.max(1.95, 3.3 * Math.sqrt(beats));
const headGlyph = (token: Token): GlyphName => (token.dur === 'w' ? 'noteWhole' : token.dur === 'h' ? 'noteHalf' : 'noteBlack');

function buildStaff(text: string, hand: Hand, kind: StaffKind, time: string, keySig: number): Staff {
  const full = beatsPerMeasure(time);
  let tied = false;
  const measures = parsePart(text, hand).map((tokens) => {
    const current = new Map<number, number>();
    const notes: Note[] = [];
    for (const token of tokens) {
      const ys = token.pitches.map((pitch) => (MIDDLE[kind] - pitch.step) / 2 + 2);
      const far = ys.reduce((a, b) => (Math.abs(b - 2) > Math.abs(a - 2) ? b : a), 2);
      const heads = token.pitches.map((pitch, i): Head => {
        const before = current.get(pitch.step) ?? keyAccidental(pitch.letter, keySig);
        const needed = kind !== 'rhythm' && !tied && before !== pitch.acc;
        if (!tied) current.set(pitch.step, pitch.acc);
        return { y: ys[i], shift: 0, acc: needed ? (pitch.acc === 1 ? 'sharp' : pitch.acc === -1 ? 'flat' : 'natural') : null };
      });
      notes.push({ token, heads, up: kind === 'rhythm' || far > 2, tip: 0, x: 0, beam: null });
      if (token.kind === 'note') tied = token.tie;
    }
    return { notes, beams: groupBeams(notes, full) };
  });
  for (const { notes, beams } of measures) {
    for (const beam of beams) {
      const ys = beam.notes.flatMap((note) => note.heads.map((head) => head.y - 2));
      beam.up = kind === 'rhythm' || Math.max(...ys) >= -Math.min(...ys);
      for (const note of beam.notes) note.up = beam.up;
    }
    for (const note of notes) placeHeads(note);
  }
  return { hand, kind, measures };
}

/** Hai nốt cách nhau một bậc không chồng lên nhau được: đẩy một nốt sang bên kia đuôi */
function placeHeads({ heads, up }: Note) {
  const order = heads.map((_, i) => i).sort((a, b) => (up ? heads[b].y - heads[a].y : heads[a].y - heads[b].y));
  for (let i = 1; i < order.length; i++) {
    const prev = heads[order[i - 1]];
    if (!prev.shift && near(Math.abs(prev.y - heads[order[i]].y), 0.5)) heads[order[i]].shift = up ? 1 : -1;
  }
}

/** Nối vạch ngang theo phách; bốn móc đơn liền nhau trong nửa ô nhịp 4/4 thì nối chung */
function groupBeams(notes: Note[], full: number): Beam[] {
  const halfBar = (half: number) => full === 4 || full === 2 ? notes.filter(({ token }) => token.start >= half * 2 - 1e-6 && token.start < half * 2 + 2 - 1e-6) : [];
  const plain = [0, 1].map((half) => {
    const inside = halfBar(half);
    return inside.length === 4 && inside.every(({ token }) => token.kind === 'note' && token.dur === 'e' && !token.triplet && !token.dotted);
  });
  const beams: Beam[] = [];
  let group: Note[] = [];
  let groupKey = '';
  const flush = () => {
    if (group.length > 1) {
      const beam: Beam = { notes: group, up: true, triplet: group[0].token.triplet };
      for (const note of group) note.beam = beam;
      beams.push(beam);
    }
    group = [];
  };
  for (const note of notes) {
    const { token } = note;
    const half = Math.floor(token.start / 2 + 1e-6);
    const key = plain[half] ? `h${half}` : `b${Math.floor(token.start + 1e-6)}${token.triplet}`;
    const beamable = token.kind === 'note' && (token.dur === 'e' || token.dur === 's');
    if (!beamable || key !== groupKey) flush();
    groupKey = key;
    if (beamable) group.push(note);
  }
  flush();
  return beams;
}

function columnsOf(staves: Staff[], m: number): Column[] {
  const starts = [...new Set(staves.flatMap((staff) => staff.measures[m]?.notes.map(({ token }) => Math.round(token.start * 960)) ?? []))].sort((a, b) => a - b);
  const length = Math.max(...staves.map((staff) => sumBeats(staff.measures[m]?.notes.map(({ token }) => token) ?? [])));
  return starts.map((tick, i) => {
    const start = tick / 960;
    let before = 0;
    let after = 0;
    for (const staff of staves)
      for (const { token, heads, beam } of staff.measures[m]?.notes ?? []) {
        if (Math.round(token.start * 960) !== tick) continue;
        const columns = accidentalColumns(heads);
        if (columns) before = Math.max(before, 0.2 + columns * 1.05);
        if (heads.some((head) => head.shift < 0)) before = Math.max(before, HEAD + (columns ? columns * 1.05 : 0));
        if (heads.some((head) => head.shift > 0)) after = Math.max(after, HEAD - 0.3);
        if (token.dotted) after = Math.max(after, 0.5);
        if (!beam && (token.dur === 'e' || token.dur === 's') && token.kind === 'note') after = Math.max(after, 0.5);
      }
    const next = i + 1 < starts.length ? starts[i + 1] / 960 : length;
    return { start, before, width: gapOf(next - start) + after };
  });
}

/** Các dấu hóa sát nhau theo chiều dọc phải xếp thành nhiều cột */
function accidentalColumns(heads: Head[]) {
  let columns = 0;
  let last = -99;
  for (const head of [...heads].sort((a, b) => a.y - b.y)) {
    if (!head.acc) continue;
    columns = head.y - last < 2.6 ? columns + 1 : Math.max(columns, 1);
    last = head.y;
  }
  return columns;
}

const LEFT = 1.1;
const RIGHT = 0.5;

/** Chia ô nhịp thành dòng sao cho số dòng ít nhất và các dòng dài gần bằng nhau */
function breakLines(widths: number[], limit: (line: number) => number) {
  const fill = (shrink: number) => {
    const lines: number[][] = [[]];
    let used = 0;
    widths.forEach((width, m) => {
      const line = lines.at(-1)!;
      if (line.length && used + width > limit(lines.length - 1) * shrink) {
        lines.push([m]);
        used = width;
      } else {
        line.push(m);
        used += width;
      }
    });
    return lines;
  };
  const best = fill(1);
  let low = 0.3;
  let high = 1;
  for (let i = 0; i < 8; i++) {
    const mid = (low + high) / 2;
    if (fill(mid).length === best.length) high = mid;
    else low = mid;
  }
  return fill(high);
}

export interface ScoreLayout {
  systems: System[];
  /** Bề ngang một khe nhạc thực tế, có thể nhỏ hơn yêu cầu nếu màn hình hẹp */
  scale: number;
}

/** bare: chỉ để đọc nốt, không có số chỉ nhịp và vạch kết bài */
export type ScoreKind = 'score' | 'rhythm' | 'bare';

export function layoutScore(score: Example, scoreKind: ScoreKind, available: number, size: number): ScoreLayout {
  const rhythm = scoreKind === 'rhythm';
  const bare = scoreKind === 'bare';
  const keySig = score.keySig ?? 0;
  const staves: Staff[] = [];
  if (score.rh) staves.push(buildStaff(score.rh, 'rh', rhythm ? 'rhythm' : (score.rhClef ?? 'treble'), score.time, keySig));
  if (score.lh) staves.push(buildStaff(score.lh, 'lh', score.lhClef ?? 'bass', score.time, keySig));
  const count = staves[0].measures.length;
  const columns = Array.from({ length: count }, (_, m) => columnsOf(staves, m));
  const widths = columns.map((list) => LEFT + RIGHT + list.reduce((sum, column) => sum + column.before + column.width, 0));

  const grand = staves.length === 2;
  const edge = grand ? 1 : 0.1;
  const clefWidth = rhythm ? 0.4 : 3.5 + (keySig ? Math.abs(keySig) * 0.95 + 0.5 : 0);
  const prefix = (line: number) => edge + clefWidth + (line === 0 && !bare ? 2.3 : 0);

  const widest = Math.max(...widths.map((width, m) => width + prefix(m === 0 ? 0 : 1))) + 0.4;
  const scale = Math.min(size, available / widest);
  const room = available / scale;
  const lines = breakLines(widths, (line) => room - prefix(line) - 0.4);

  const extents = staves.map((staff) => staffExtents(staff));
  const systems = lines.map((line, l) => {
    const natural = line.reduce((sum, m) => sum + widths[m], 0);
    const space = room - prefix(l) - 0.4;
    // Dòng cuối thưa nốt thì không kéo giãn cho hết bề ngang
    const stretch = Math.min(space / natural, lines.length === 1 || l === lines.length - 1 ? 1.35 : 2.2);
    return drawSystem({ score, staves, columns, line, stretch, first: l === 0, last: l === lines.length - 1, edge, clefWidth, prefix: prefix(l), extents, rhythm, bare, keySig });
  });
  return { systems, scale };
}

const stemless = (token: Token) => token.dur === 'w';

/** Chiều dài đuôi chưa tính vạch ngang */
function naturalTip({ heads, up, token }: Note) {
  const ys = heads.map((head) => head.y);
  if (stemless(token)) return up ? Math.min(...ys) : Math.max(...ys);
  const length = token.dur === 's' ? 3.9 : 3.5;
  return up ? Math.min(Math.min(...ys) - length, 2) : Math.max(Math.max(...ys) + length, 2);
}

/** Khoảng cao thấp nhất mà nốt và số ngón của một khuông chiếm */
function staffExtents(staff: Staff) {
  let top = staff.kind === 'rhythm' ? 0 : -1.4;
  let bottom = staff.kind === 'rhythm' ? 3.7 : staff.kind === 'treble' ? 5.2 : 4.4;
  for (const { notes } of staff.measures)
    for (const note of notes) {
      if (note.token.kind !== 'note') continue;
      const ys = note.heads.map((head) => head.y);
      const tip = naturalTip(note);
      let high = Math.min(...ys, tip) - 0.6;
      let low = Math.max(...ys, tip) + 0.6;
      if (note.token.triplet) (note.up ? (high -= 1.5) : (low += 1.5));
      if (note.token.staccato) (note.up ? (low += 0.8) : (high -= 0.8));
      if (note.token.fingers.length) {
        if (staff.hand === 'rh') high = Math.min(high, 0) - 1.5 * note.token.fingers.length;
        else low = Math.max(low, 4) + 1.5 * note.token.fingers.length;
      }
      top = Math.min(top, high);
      bottom = Math.max(bottom, low);
    }
  const slurred = staff.measures.some(({ notes }) => notes.some(({ token }) => token.slurStart));
  return { top: top - (slurred ? 1.4 : 0), bottom: bottom + (slurred ? 1.8 : 0) };
}

interface DrawOptions {
  score: Example;
  staves: Staff[];
  columns: Column[][];
  line: number[];
  stretch: number;
  first: boolean;
  last: boolean;
  edge: number;
  clefWidth: number;
  prefix: number;
  extents: { top: number; bottom: number }[];
  rhythm: boolean;
  bare: boolean;
  keySig: number;
}

function drawSystem(options: DrawOptions): System {
  const { score, staves, columns, line, stretch, first, last, edge, clefWidth, prefix, extents, rhythm, bare, keySig } = options;
  const shapes: Shape[] = [];
  const offsets = staves.map((_, i) => (i === 0 ? 0 : Math.max(8, extents[0].bottom - extents[1].top + 0.6)));
  const lastOffset = offsets.at(-1)!;

  // Vị trí ngang của từng cột, giữ nguyên chỗ dành cho dấu hóa khi giãn dòng
  let x = prefix;
  const measureX: number[] = [];
  const columnX = line.map((m) => {
    measureX.push(x);
    x += LEFT * stretch;
    const list = columns[m].map((column) => {
      x += column.before;
      const at = x;
      x += column.width * stretch;
      return at;
    });
    x += RIGHT;
    return list;
  });
  const end = x;

  staves.forEach((staff, s) => {
    const dy = offsets[s];
    const own: Shape[] = [];
    const bar = staff.kind === 'rhythm' ? [1, 3] : [0, 4];
    for (let i = 0; i < 5; i++) if (!rhythm || i === 2) own.push({ type: 'line', x1: edge, y1: i, x2: end, y2: i, width: 0.11 });
    drawPrefix(own, staff.kind, edge, clefWidth, keySig, first && !bare ? score.time : null);

    line.forEach((m, i) => {
      const { notes, beams } = staff.measures[m];
      for (const note of notes) {
        const column = columns[m].findIndex((item) => near(item.start, Math.round(note.token.start * 960) / 960));
        note.x = columnX[i][column];
        note.tip = naturalTip(note);
      }
      const right = measureX[i + 1] ?? end;
      const restOnly = notes.every(({ token }) => token.kind === 'rest');
      if (restOnly) own.push({ type: 'glyph', name: 'restWhole', x: (measureX[i] + right - GLYPHS.restWhole.width) / 2, y: 1 });
      for (const beam of beams) drawBeam(own, beam);
      if (!restOnly) for (const note of notes) drawNote(own, note, staff);
      // Vạch nhịp nối liền hai khuông vẽ ở dưới; khuông đơn vẽ tại đây
      if (staves.length === 1 && !(last && i === line.length - 1)) own.push({ type: 'line', x1: right, y1: bar[0], x2: right, y2: bar[1], width: 0.14 });
    });
    drawCurves(own, staff, line, prefix, end);
    for (const shape of own) shapes.push(shiftShape(shape, dy));
  });

  const [top, bottom] = rhythm ? [1, 3] : [0, lastOffset + 4];
  if (staves.length === 2) {
    const height = bottom - top;
    shapes.push({ type: 'glyph', name: 'brace', x: edge - 0.85, y: bottom, scaleY: height / 4 });
    shapes.push({ type: 'line', x1: edge, y1: top, x2: edge, y2: bottom, width: 0.14 });
    line.forEach((_, i) => {
      const right = measureX[i + 1] ?? end;
      if (!(last && i === line.length - 1)) shapes.push({ type: 'line', x1: right, y1: top, x2: right, y2: bottom, width: 0.14 });
    });
  }
  if (last && bare) shapes.push({ type: 'line', x1: end, y1: top, x2: end, y2: bottom, width: 0.14 });
  else if (last) {
    shapes.push({ type: 'line', x1: end - 0.9, y1: top, x2: end - 0.9, y2: bottom, width: 0.14 });
    shapes.push({ type: 'line', x1: end - 0.25, y1: top, x2: end - 0.25, y2: bottom, width: 0.5 });
    if (score.repeat) for (const dy of offsets) for (const y of [1.5, 2.5]) shapes.push({ type: 'dot', x: end - 1.45, y: y + dy, r: 0.22 });
  }

  let low = lastOffset + extents.at(-1)!.bottom;
  if (score.counts) {
    drawCounts(shapes, options, columnX, measureX, end, low + 1.5);
    low += 2.1;
  }
  return { shapes, width: end + 0.1, top: extents[0].top, bottom: low };
}

function shiftShape(shape: Shape, dy: number): Shape {
  if (!dy) return shape;
  if (shape.type === 'line') return { ...shape, y1: shape.y1 + dy, y2: shape.y2 + dy };
  if (shape.type === 'path') return { ...shape, d: shape.d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, px: string, py: string) => `${px} ${round(Number(py) + dy)}`) };
  return { ...shape, y: shape.y + dy };
}

function drawPrefix(out: Shape[], kind: StaffKind, edge: number, clefWidth: number, keySig: number, time: string | null) {
  if (kind !== 'rhythm') {
    out.push({ type: 'glyph', name: kind === 'treble' ? 'gClef' : 'fClef', x: edge + 0.5, y: kind === 'treble' ? 3 : 1 });
    const ys = keySig > 0 ? SHARP_Y : FLAT_Y;
    for (let i = 0; i < Math.abs(keySig); i++)
      out.push({ type: 'glyph', name: keySig > 0 ? 'sharp' : 'flat', x: edge + 3.6 + i * 0.95, y: ys[i] + (kind === 'bass' ? 1 : 0) });
  }
  if (!time) return;
  const x = edge + clefWidth + 0.2;
  time.split('/').forEach((digit, i) => {
    const name = `time${digit}` as GlyphName;
    out.push({ type: 'glyph', name, x: x + (1.8 - GLYPHS[name].width) / 2, y: 1 + i * 2 });
  });
}

const stemX = (note: Note) => note.x + (note.up ? HEAD - 0.06 : 0.06);

function drawNote(out: Shape[], note: Note, staff: Staff) {
  const { token, heads, x, up } = note;
  const { id } = token;
  if (token.kind === 'space') return;
  if (token.kind === 'rest') {
    const name = ({ w: 'restWhole', h: 'restHalf', q: 'restQuarter', e: 'rest8', s: 'rest16' } as const)[token.dur];
    out.push({ type: 'glyph', name, x, y: token.dur === 'w' ? 1 : 2, id });
    if (token.dotted) out.push({ type: 'dot', x: x + GLYPHS[name].width + 0.4, y: 1.5, r: 0.2, id });
    return;
  }

  const width = GLYPHS[headGlyph(token)].width;
  const ys = heads.map((head) => head.y);
  const high = Math.min(...ys);
  const low = Math.max(...ys);

  if (staff.kind !== 'rhythm') {
    const left = x - 0.38 - (heads.some((head) => head.shift < 0) ? HEAD : 0);
    const right = x + width + 0.38 + (heads.some((head) => head.shift > 0) ? HEAD : 0);
    for (let y = -1; y >= high - 1e-6; y--) out.push({ type: 'line', x1: left, y1: y, x2: right, y2: y, width: 0.16, id });
    for (let y = 5; y <= low + 1e-6; y++) out.push({ type: 'line', x1: left, y1: y, x2: right, y2: y, width: 0.16, id });
  }

  const dotX = x + width + 0.45 + (heads.some((head) => head.shift > 0) ? HEAD - 0.1 : 0);
  let column = 0;
  let lastAcc = -99;
  for (const head of [...heads].sort((a, b) => a.y - b.y)) {
    out.push({ type: 'glyph', name: headGlyph(token), x: x + head.shift * (HEAD - 0.1), y: head.y, id });
    if (head.acc) {
      column = head.y - lastAcc < 2.6 ? column + 1 : 0;
      lastAcc = head.y;
      const left = heads.some((item) => item.shift < 0) ? HEAD - 0.1 : 0;
      out.push({ type: 'glyph', name: head.acc, x: x - left - GLYPHS[head.acc].width - 0.2 - column * 1.05, y: head.y, id });
    }
    if (token.dotted) out.push({ type: 'dot', x: dotX, y: Number.isInteger(head.y) ? head.y - 0.5 : head.y, r: 0.2, id });
  }

  if (!stemless(token)) {
    const sx = stemX(note);
    out.push({ type: 'line', x1: sx, y1: up ? low - 0.17 : high + 0.17, x2: sx, y2: note.tip, width: 0.12, id });
    if (!note.beam && (token.dur === 'e' || token.dur === 's')) {
      const name = `flag${token.dur === 'e' ? 8 : 16}${up ? 'Up' : 'Down'}` as GlyphName;
      out.push({ type: 'glyph', name, x: sx - 0.06, y: note.tip, id });
    }
  }
  if (token.staccato) out.push({ type: 'dot', x: x + width / 2, y: up ? low + staccatoGap(low, 1) : high - staccatoGap(high, -1), r: 0.2, id });

  // Số ngón: tay phải ghi trên, tay trái ghi dưới, nốt cao ở trên
  const fingers = [...token.fingers].reverse();
  const tuplet = note.beam?.triplet ? 1.5 : 0;
  const center = x + width / 2;
  if (fingers.length && staff.hand === 'rh') {
    const dot = token.staccato && !up ? 0.8 : 0;
    const base = Math.min(up ? note.tip - tuplet : high, 0.1) - 0.9 - dot;
    fingers.forEach((finger, i) => out.push({ type: 'text', x: center, y: base - (fingers.length - 1 - i) * 1.4, text: String(finger), size: 1.5, tone: 'finger', id }));
  } else if (fingers.length) {
    const dot = token.staccato && up ? 0.8 : 0;
    const base = Math.max(up ? low : note.tip + tuplet, 3.9) + 1.9 + dot;
    fingers.forEach((finger, i) => out.push({ type: 'text', x: center, y: base + i * 1.4, text: String(finger), size: 1.5, tone: 'finger', id }));
  }
}

/** Chấm nảy nằm trong khe, không đè lên dòng kẻ */
function staccatoGap(y: number, direction: 1 | -1) {
  const target = y + direction;
  return Number.isInteger(target) && target >= 0 && target <= 4 ? 1.5 : 1;
}

function drawBeam(out: Shape[], beam: Beam) {
  const { notes, up } = beam;
  const sign = up ? -1 : 1;
  const a = notes[0];
  const b = notes.at(-1)!;
  const span = stemX(b) - stemX(a);
  const slope = Math.max(-0.22, Math.min(0.22, (b.tip - a.tip) / span)) * 0.5;
  const at = (note: Note) => slope * (stemX(note) - stemX(a));
  const min = notes.some(({ token }) => token.dur === 's') ? 3.4 : 2.9;
  // Dời cả vạch ra xa cho tới khi nốt nào cũng đủ chiều dài đuôi
  const bases = notes.map((note) => {
    const ys = note.heads.map((head) => head.y);
    return (up ? Math.min(...ys) - min : Math.max(...ys) + min) - at(note);
  });
  const base = up ? Math.min(...bases, 2 - at(b), 2) : Math.max(...bases, 2 - at(b), 2);
  for (const note of notes) note.tip = base + at(note);

  const bar = (x1: number, x2: number, level: number, id: string) => {
    const shift = -sign * level * 0.78;
    const y1 = base + slope * (x1 - stemX(a)) + shift;
    const y2 = base + slope * (x2 - stemX(a)) + shift;
    const thick = -sign * 0.5;
    out.push({ type: 'path', d: `M${pt(x1, y1)} L${pt(x2, y2)} L${pt(x2, y2 + thick)} L${pt(x1, y1 + thick)} Z`, id });
  };
  notes.slice(1).forEach((note, i) => bar(stemX(notes[i]) - 0.06, stemX(note) + 0.06, 0, note.token.id));
  notes.forEach((note, i) => {
    if (note.token.dur !== 's') return;
    const next = notes[i + 1];
    const prev = notes[i - 1];
    if (next?.token.dur === 's') bar(stemX(note) - 0.06, stemX(next) + 0.06, 1, next.token.id);
    else if (prev?.token.dur !== 's') {
      const toward = prev ? -1.1 : 1.1;
      bar(Math.min(stemX(note), stemX(note) + toward), Math.max(stemX(note), stemX(note) + toward), 1, note.token.id);
    }
  });
  if (beam.triplet) {
    const middle = (stemX(a) + stemX(b)) / 2;
    out.push({ type: 'text', x: middle, y: base + slope * (middle - stemX(a)) + (up ? -0.5 : 1.6), text: '3', size: 1.5, tone: 'tuplet' });
  }
}

const round = (value: number) => Math.round(value * 1000) / 1000;
const pt = (x: number, y: number) => `${round(x)} ${round(y)}`;

/** Đường cong dày ở giữa, nhọn hai đầu; middle là độ cao của điểm cong nhất */
function curve(x1: number, y1: number, x2: number, y2: number, middle: number): string {
  const control = (y: number) => (middle - 0.25 * y) / 0.75;
  const inset = Math.min(2.5, (x2 - x1) * 0.25);
  const thick = middle < (y1 + y2) / 2 ? 0.28 : -0.28;
  const c1 = control(y1);
  const c2 = control(y2);
  return `M${pt(x1, y1)} C${pt(x1 + inset, c1)} ${pt(x2 - inset, c2)} ${pt(x2, y2)} C${pt(x2 - inset, c2 + thick)} ${pt(x1 + inset, c1 + thick)} ${pt(x1, y1)} Z`;
}

function drawCurves(out: Shape[], staff: Staff, line: number[], left: number, right: number) {
  const visible = new Set(line);
  const flat = staff.measures.flatMap(({ notes }, m) => notes.map((note) => ({ note, m })));
  const width = (note: Note) => GLYPHS[headGlyph(note.token)].width;

  flat.forEach(({ note, m }, i) => {
    if (!note.token.tie) return;
    const next = flat[i + 1];
    const from = visible.has(m);
    const to = visible.has(next.m);
    if (!from && !to) return;
    for (const { y } of note.heads) {
      const side = note.up ? 1 : -1;
      const x1 = from ? note.x + width(note) * 0.75 : left - 0.6;
      const x2 = to ? next.note.x + width(next.note) * 0.25 : right - 0.3;
      out.push({ type: 'path', d: curve(x1, y + side * 0.7, x2, y + side * 0.7, y + side * 1.35), id: note.token.id });
    }
  });

  let start = -1;
  flat.forEach(({ note }, i) => {
    if (note.token.slurStart) start = i;
    if (!note.token.slurEnd || start < 0) return;
    const inside = flat.slice(start, i + 1);
    start = -1;
    const shown = inside.filter(({ m, note: item }) => visible.has(m) && item.token.kind === 'note').map(({ note: item }) => item);
    if (!shown.length) return;
    const above = !inside.every(({ note: item }) => item.up || item.token.kind !== 'note');
    const sign = above ? -1 : 1;
    const clear = (item: Note) => {
      const ys = item.heads.map((head) => head.y);
      const fingers = staff.hand === 'rh' && above && item.token.fingers.length ? 1.7 : 0;
      const edgeY = above ? Math.min(...ys, item.up ? item.tip : Infinity) : Math.max(...ys, item.up ? -Infinity : item.tip);
      return (fingers ? Math.min(edgeY, 0.1) : edgeY) + sign * (0.75 + fingers);
    };
    const firstNote = shown[0];
    const lastNote = shown.at(-1)!;
    const starts = firstNote === inside[0].note;
    const ends = lastNote === inside.at(-1)!.note;
    const x1 = starts ? firstNote.x + width(firstNote) / 2 : left - 0.6;
    const x2 = ends ? lastNote.x + width(lastNote) / 2 : right - 0.3;
    const y1 = clear(firstNote);
    const y2 = clear(lastNote);
    const peaks = shown.map(clear);
    const bow = Math.min(1.5, 0.5 + (x2 - x1) * 0.05);
    const middle = above ? Math.min(...peaks.map((y) => y - 0.3), (y1 + y2) / 2 - bow) : Math.max(...peaks.map((y) => y + 0.3), (y1 + y2) / 2 + bow);
    if (x2 - x1 > 0.5) out.push({ type: 'path', d: curve(x1, y1, x2, y2, middle) });
  });
}

/** Cách đếm: số ở mỗi phách, "và" ở nửa phách, "e", "a" ở phần tư phách, "la li" cho chùm ba */
function drawCounts(out: Shape[], { score, staves, columns, line }: DrawOptions, columnX: number[][], measureX: number[], end: number, y: number) {
  const full = beatsPerMeasure(score.time);
  line.forEach((m, i) => {
    const length = Math.max(...staves.map((staff) => sumBeats(staff.measures[m].notes.map(({ token }) => token))));
    const offset = score.pickup && m === 0 ? full - score.pickup : 0;
    const xs = columnX[i];
    const starts = columns[m].map((column) => column.start);
    const right = (measureX[i + 1] ?? end) - 0.3;
    const xAt = (beat: number) => {
      const k = starts.filter((start) => start <= beat + 1e-6).length - 1;
      const nextStart = starts[k + 1] ?? length;
      const nextX = xs[k + 1] ?? right;
      return xs[k] + ((beat - starts[k]) / (nextStart - starts[k])) * (nextX - xs[k]);
    };
    const points = new Set([...starts.map((start) => Math.round(start * 960)), ...Array.from({ length: Math.round(length) }, (_, beat) => beat * 960)]);
    for (const tick of [...points].sort((a, b) => a - b)) {
      const beat = tick / 960;
      const part = beat - Math.floor(beat + 1e-6);
      const label = near(part, 0) || part < 1e-3 ? String(Math.floor(beat + 1e-6) + 1 + offset) : Math.abs(part - 0.5) < 0.01 ? 'và' : Math.abs(part - 0.25) < 0.01 ? 'e' : Math.abs(part - 0.75) < 0.01 ? 'a' : part < 0.5 ? 'la' : 'li';
      const sounding = staves.some((staff) => staff.measures[m].notes.some(({ token }) => token.kind === 'note' && Math.abs(token.start - beat) < 0.01));
      out.push({ type: 'text', x: xAt(beat) + HEAD / 2, y, text: label, size: 1.5, tone: sounding ? 'count' : 'held' });
    }
  });
}
