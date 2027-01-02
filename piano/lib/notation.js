// Đọc và kiểm tra nốt nhạc viết dạng chữ, dùng chung cho web và scripts/validate-piano.mjs.
//
// Mỗi nốt: <cao độ><trường độ>[.][t][~][!][=số ngón], các ô nhịp cách nhau bằng "|".
//   C4q=1      Đô 4, nốt đen, ngón 1
//   C3+E3+G3w  hợp âm Đô trưởng, nốt tròn      E4q.  nốt đen chấm dôi
//   G4w~       nối sang nốt kế cùng cao độ     C4et  móc đơn trong chùm ba
//   Rq         lặng đen                        Xq    khoảng trống, không vẽ gì
//   (C4q D4q)  hai nốt trong một dấu luyến     C4q!  nốt nảy (staccato)
// Trường độ: w tròn, h trắng, q đen, e móc đơn, s móc đôi.

export const BEATS = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
const LETTERS = 'CDEFGAB';
const SEMITONES = [0, 2, 4, 5, 7, 9, 11];
const PITCH = /^([A-G])(#|b)?(\d)$/;
const TOKEN = /^(\()?(R|X|[A-G][#b]?\d(?:\+[A-G][#b]?\d)*)([whqes])(\.)?(t)?(~)?(!)?(?:=([1-5](?:-[1-5])*))?(\))?$/;

/** 'F#4' → { step, acc, midi }; step đếm theo bậc trên khuông nhạc, không tính dấu hóa */
export function parsePitch(name) {
  const match = PITCH.exec(name);
  if (!match) throw new Error(`Cao độ không hợp lệ: "${name}"`);
  const index = LETTERS.indexOf(match[1]);
  const acc = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  const octave = Number(match[3]);
  return { name, letter: match[1], octave, acc, step: octave * 7 + index, midi: (octave + 1) * 12 + SEMITONES[index] + acc };
}

function parseToken(text) {
  const match = TOKEN.exec(text);
  if (!match) throw new Error(`Nốt viết sai: "${text}"`);
  const [, open, body, dur, dot, triplet, tie, staccato, fingers, close] = match;
  const silent = body === 'R' || body === 'X';
  const pitches = silent ? [] : body.split('+').map(parsePitch);
  const digits = fingers ? fingers.split('-').map(Number) : [];
  if (digits.length && digits.length !== pitches.length) throw new Error(`Số ngón không khớp số nốt: "${text}"`);
  return {
    pitches,
    kind: body === 'R' ? 'rest' : body === 'X' ? 'space' : 'note',
    dur,
    dotted: Boolean(dot),
    triplet: Boolean(triplet),
    tie: Boolean(tie),
    staccato: Boolean(staccato),
    slurStart: Boolean(open),
    slurEnd: Boolean(close),
    fingers: digits,
    beats: BEATS[dur] * (dot ? 1.5 : 1) * (triplet ? 2 / 3 : 1),
    start: 0,
    id: '',
  };
}

/** Một bè → danh sách ô nhịp; hand là tiền tố của id nốt */
export function parsePart(text, hand) {
  return text
    .trim()
    .split(/\s*\|\s*/)
    .map((measure, m) => {
      let start = 0;
      return measure.split(/\s+/).map((word, i) => {
        const token = parseToken(word);
        token.start = start;
        token.id = `${hand}-${m}-${i}`;
        start += token.beats;
        return token;
      });
    });
}

export const sumBeats = (measure) => measure.reduce((sum, token) => sum + token.beats, 0);

/** '3/4' → 3 phách mỗi ô nhịp, tính theo nốt đen */
export function beatsPerMeasure(time) {
  const [top, bottom] = time.split('/').map(Number);
  return (top * 4) / bottom;
}

const close = (a, b) => Math.abs(a - b) < 1e-6;

/** Liệt kê lỗi: thiếu hoặc thừa phách, hai tay lệch nhau, dấu nối không có nốt cùng cao độ theo sau */
export function scoreErrors({ rh, lh, time, pickup = 0 }) {
  const errors = [];
  const full = beatsPerMeasure(time);
  const parts = [];
  for (const [hand, text] of [['rh', rh], ['lh', lh]]) {
    if (!text) continue;
    let measures;
    try {
      measures = parsePart(text, hand);
    } catch (error) {
      errors.push(`${hand}: ${error.message}`);
      continue;
    }
    parts.push(measures);
    measures.forEach((measure, m) => {
      let expected = full;
      if (pickup && m === 0) expected = pickup;
      else if (pickup && m === measures.length - 1) expected = full - pickup;
      if (!close(sumBeats(measure), expected)) errors.push(`${hand} ô ${m + 1}: có ${sumBeats(measure)} phách, cần ${expected}`);
    });
    const flat = measures.flat();
    let slur = false;
    flat.forEach((token, i) => {
      if (token.tie) {
        const next = flat[i + 1];
        const same = next && next.pitches.map((p) => p.midi).join() === token.pitches.map((p) => p.midi).join();
        if (!same) errors.push(`${hand} ${token.id}: dấu nối nhưng nốt sau khác cao độ`);
      }
      if (token.slurStart) {
        if (slur) errors.push(`${hand} ${token.id}: mở dấu luyến khi dấu trước chưa đóng`);
        slur = true;
      }
      if (token.slurEnd) {
        if (!slur) errors.push(`${hand} ${token.id}: đóng dấu luyến chưa mở`);
        slur = false;
      }
    });
    if (slur) errors.push(`${hand}: dấu luyến chưa đóng`);
  }
  if (!parts.length && !errors.length) errors.push('không có nốt nào');
  if (parts.length === 2 && parts[0].length !== parts[1].length) errors.push(`hai tay lệch số ô nhịp: ${parts[0].length} và ${parts[1].length}`);
  return errors;
}

/**
 * Các thời điểm phải bấm phím, theo thứ tự. Nốt được nối tới không bấm lại mà cộng trường độ vào nốt trước.
 * hands: 'both', 'rh' hoặc 'lh'.
 */
export function buildTimeline({ rh, lh, repeat = false }, hands = 'both') {
  const parts = [['rh', rh], ['lh', lh]]
    .filter(([hand, text]) => text && (hands === 'both' || hands === hand))
    .map(([hand, text]) => [hand, parsePart(text, hand)]);
  const count = Math.max(...parts.map(([, measures]) => measures.length));
  const starts = [0];
  for (let m = 0; m < count; m++) starts.push(starts[m] + Math.max(...parts.map(([, measures]) => (measures[m] ? sumBeats(measures[m]) : 0))));

  const byBeat = new Map();
  for (const [hand, measures] of parts) {
    let held = null;
    measures.forEach((measure, m) => {
      for (const token of measure) {
        const beat = starts[m] + token.start;
        if (token.kind === 'note') {
          if (held) {
            for (const note of held) {
              note.beats += token.beats;
              note.ids.push(token.id);
            }
          } else {
            const notes = token.pitches.map((pitch, i) => ({ hand, midi: pitch.midi, name: pitch.name, finger: token.fingers[i] ?? null, beats: token.staccato ? token.beats / 2 : token.beats, ids: [token.id] }));
            const key = Math.round(beat * 960);
            const event = byBeat.get(key) ?? { beat, measure: m, notes: [] };
            event.notes.push(...notes);
            byBeat.set(key, event);
            held = notes;
          }
          if (!token.tie) held = null;
        } else held = null;
      }
    });
  }
  const events = [...byBeat.values()].sort((a, b) => a.beat - b.beat);
  const length = starts[count];
  if (repeat) events.push(...events.map((event) => ({ ...event, beat: event.beat + length })));
  return { events, length: repeat ? length * 2 : length, measureStarts: starts };
}
