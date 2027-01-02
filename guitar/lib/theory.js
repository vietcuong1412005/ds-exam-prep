/**
 * Nhạc lý dùng chung cho trang web và scripts/validate-guitar.mjs, viết bằng JS thuần.
 * Tên nốt viết bằng # và b (C#, Bb); hàm pretty() đổi sang ♯ và ♭ khi hiển thị.
 * Thế bấm là mảng 6 ngăn từ dây 6 tới dây 1, null là dây không gảy, giống cách viết x32010.
 */

/** Cao độ MIDI của dây 1 tới dây 6 khi để buông */
export const TUNING = [64, 59, 55, 50, 45, 40];
export const STRING_NAMES = ['E', 'B', 'G', 'D', 'A', 'E'];
export const LAST_FRET = 15;

const LETTERS = 'CDEFGAB';
const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const mod = (value, size) => ((value % size) + size) % size;

export const midiAt = (string, fret) => TUNING[string - 1] + fret;
export const pcAt = (string, fret) => mod(midiAt(string, fret), 12);

export function parseNote(name) {
  const match = /^([A-G])(#{0,2}|b{0,2})(\d)?$/.exec(name);
  if (!match) throw new Error(`Tên nốt sai: ${name}`);
  const letter = LETTERS.indexOf(match[1]);
  const acc = match[2].startsWith('b') ? -match[2].length : match[2].length;
  const octave = match[3] === undefined ? null : Number(match[3]);
  return { letter, acc, pc: mod(NATURAL[letter] + acc, 12), midi: octave === null ? null : 12 * (octave + 1) + NATURAL[letter] + acc, octave };
}
export const pcOf = (name) => parseNote(name).pc;

/** Bậc → [số bước chữ cái, số nửa cung] tính từ nốt gốc */
export const DEGREES = {
  1: [0, 0], b2: [1, 1], 2: [1, 2], b3: [2, 3], 3: [2, 4], 4: [3, 5], '#4': [3, 6], b5: [4, 6], 5: [4, 7], '#5': [4, 8],
  b6: [5, 8], 6: [5, 9], bb7: [6, 9], b7: [6, 10], 7: [6, 11], b9: [8, 13], 9: [8, 14], '#9': [8, 15], 11: [10, 17], '#11': [10, 18], b13: [12, 20], 13: [12, 21],
};
export const semitones = (degree) => DEGREES[degree][1];

/** Nốt cách gốc một bậc, viết đúng chữ cái: spell('Ab', 'b3') là Cb */
export function spell(root, degree) {
  const base = parseNote(root);
  const [steps, semis] = DEGREES[degree];
  const letter = mod(base.letter + steps, 7);
  const acc = mod(base.pc + semis - NATURAL[letter] + 6, 12) - 6;
  return LETTERS[letter] + (acc < 0 ? 'b'.repeat(-acc) : '#'.repeat(acc));
}

export const pretty = (text) =>
  text
    .replace(/bb7/g, '𝄫7')
    .replace(/#/g, '♯')
    .replace(/([A-G♭])b/g, '$1♭')
    .replace(/([A-G♭])b/g, '$1♭')
    .replace(/b(?=\d|[IV])/g, '♭');

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** Tên thường gặp của một cao độ khi không có giọng nào đi kèm */
export const COMMON = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Chọn cách viết gốc ít dấu hóa nhất cho một tập bậc, ví dụ gam thứ trên phím đen thứ nhất là C# chứ không phải Db */
export function bestRoot(pc, degrees) {
  const cost = (root) => degrees.reduce((sum, degree) => sum + Math.abs(parseNote(spell(root, degree)).acc) ** 2, 0);
  const gap = cost(FLAT[pc]) - cost(SHARP[pc]);
  // Hòa nhau chỉ có F♯/G♭ trưởng và E♭/D♯ thứ, lấy tên dân guitar hay gọi
  return gap < 0 || (gap === 0 && pc !== 6) ? FLAT[pc] : SHARP[pc];
}

// Hợp âm

export const QUALITIES = {
  '': { degrees: ['1', '3', '5'], name: 'trưởng' },
  m: { degrees: ['1', 'b3', '5'], name: 'thứ' },
  dim: { degrees: ['1', 'b3', 'b5'], name: 'giảm' },
  aug: { degrees: ['1', '3', '#5'], name: 'tăng' },
  sus4: { degrees: ['1', '4', '5'], name: 'treo bậc 4' },
  sus2: { degrees: ['1', '2', '5'], name: 'treo bậc 2' },
  6: { degrees: ['1', '3', '5', '6'], name: 'sáu' },
  m6: { degrees: ['1', 'b3', '5', '6'], name: 'thứ sáu' },
  '6/9': { degrees: ['1', '3', '5', '6', '9'], name: 'sáu chín' },
  add9: { degrees: ['1', '3', '5', '9'], name: 'thêm bậc 9' },
  madd9: { degrees: ['1', 'b3', '5', '9'], name: 'thứ thêm bậc 9' },
  7: { degrees: ['1', '3', '5', 'b7'], name: 'bảy (át)' },
  maj7: { degrees: ['1', '3', '5', '7'], name: 'trưởng bảy' },
  m7: { degrees: ['1', 'b3', '5', 'b7'], name: 'thứ bảy' },
  'm(maj7)': { degrees: ['1', 'b3', '5', '7'], name: 'thứ, bậc 7 trưởng' },
  m7b5: { degrees: ['1', 'b3', 'b5', 'b7'], name: 'nửa giảm' },
  dim7: { degrees: ['1', 'b3', 'b5', 'bb7'], name: 'giảm bảy' },
  '7#5': { degrees: ['1', '3', '#5', 'b7'], name: 'bảy tăng bậc 5' },
  '7sus4': { degrees: ['1', '4', '5', 'b7'], name: 'bảy treo' },
  '7b9': { degrees: ['1', '3', '5', 'b7', 'b9'], name: 'bảy, chín giáng' },
  '7#9': { degrees: ['1', '3', '5', 'b7', '#9'], name: 'bảy, chín thăng' },
  9: { degrees: ['1', '3', '5', 'b7', '9'], name: 'chín' },
  maj9: { degrees: ['1', '3', '5', '7', '9'], name: 'trưởng chín' },
  m9: { degrees: ['1', 'b3', '5', 'b7', '9'], name: 'thứ chín' },
  11: { degrees: ['1', '3', '5', 'b7', '9', '11'], name: 'mười một' },
  m11: { degrees: ['1', 'b3', '5', 'b7', '9', '11'], name: 'thứ mười một' },
  13: { degrees: ['1', '3', '5', 'b7', '9', '11', '13'], name: 'mười ba' },
  maj13: { degrees: ['1', '3', '5', '7', '9', '11', '13'], name: 'trưởng mười ba' },
};

export function parseChord(symbol) {
  const match = /^([A-G](?:#|b)?)(.*?)(?:\/([A-G](?:#|b)?))?$/.exec(symbol);
  if (!match || !QUALITIES[match[2]]) throw new Error(`Hợp âm lạ: ${symbol}`);
  const [, root, quality, bass] = match;
  const { degrees } = QUALITIES[quality];
  return { root, quality, bass: bass ?? null, degrees, notes: degrees.map((degree) => spell(root, degree)) };
}

/** Cách ghi hiện lên màn hình: Bm7b5 thành Bm7♭5, Bdim7 thành B°7 */
export const chordLabel = (symbol) => pretty(symbol.replace(/dim/, '°').replace(/aug/, '+').replace(/7([b#]\d+)$/, '7($1)').replace('m7(b5)', 'm7b5').replace('7(#5)', '7#5'));

const frets = (text) => [...text].map((char) => (char === 'x' ? null : parseInt(char, 36)));

/** Thế bấm quen tay ở đầu cần đàn */
const OPEN = Object.fromEntries(
  Object.entries({
    C: 'x32010', D: 'xx0232', E: '022100', G: '320003', A: 'x02220', F: '133211',
    Am: 'x02210', Dm: 'xx0231', Em: '022000', Bm: 'x24432',
    A7: 'x02020', B7: 'x21202', C7: 'x32310', D7: 'xx0212', E7: '020100', G7: '320001',
    Amaj7: 'x02120', Cmaj7: 'x32000', Dmaj7: 'xx0222', Fmaj7: 'xx3210', Gmaj7: '320002', Emaj7: '021100',
    Am7: 'x02010', Dm7: 'xx0211', Em7: '022030',
    Cadd9: 'x32030', Gadd9: '300203', Dsus4: 'xx0233', Dsus2: 'xx0230', Asus4: 'x02230', Asus2: 'x02200', Esus4: '022200', Csus4: 'x33011', Csus2: 'x30033', Gsus4: '330013',
    C6: 'x32210', G6: '320000', D6: 'xx0202', E6: '022120', A6: 'x02222', G7sus4: '330011', D7sus4: 'xx0213', A7sus4: 'x02030', E7sus4: '020200', 'G/B': 'x20033', 'C/E': '032010', 'D/F#': '2x0232', 'F/A': 'x03211', 'Am/G': '3x2210', 'C/G': '332010',
  }).map(([symbol, text]) => [symbol, frets(text)])
);

/** Thế dời được: số ngăn tính từ ngăn có nốt gốc, r là dây chứa gốc */
const MOVABLE = {
  '': [[6, [0, 2, 2, 1, 0, 0]], [5, [null, 0, 2, 2, 2, 0]]],
  m: [[6, [0, 2, 2, 0, 0, 0]], [5, [null, 0, 2, 2, 1, 0]]],
  dim: [[5, [null, 0, 1, 2, 1, null]]],
  aug: [[5, [null, 0, 3, 2, 2, 1]]],
  sus4: [[6, [0, 2, 2, 2, 0, 0]], [5, [null, 0, 2, 2, 3, 0]]],
  sus2: [[5, [null, 0, 2, 2, 0, 0]]],
  6: [[6, [0, 2, 2, 1, 2, 0]], [5, [null, 0, 2, 2, 2, 2]]],
  m6: [[5, [null, 0, 2, 2, 1, 2]]],
  '6/9': [[5, [null, 0, -1, -1, 0, 0]]],
  add9: [[5, [null, 0, 2, 4, 2, 0]]],
  madd9: [[5, [null, 0, 2, 4, 1, 0]]],
  7: [[6, [0, 2, 0, 1, 0, 0]], [5, [null, 0, 2, 0, 2, 0]]],
  maj7: [[6, [0, null, 1, 1, 0, null]], [5, [null, 0, 2, 1, 2, 0]]],
  m7: [[6, [0, 2, 0, 0, 0, 0]], [5, [null, 0, 2, 0, 1, 0]]],
  'm(maj7)': [[5, [null, 0, 2, 1, 1, 0]]],
  m7b5: [[5, [null, 0, 1, 0, 1, null]]],
  dim7: [[5, [null, 0, 1, 2, 1, 2]]],
  '7#5': [[6, [0, null, 0, 1, 1, null]]],
  '7sus4': [[6, [0, 2, 0, 2, 0, 0]], [5, [null, 0, 2, 0, 3, 0]]],
  '7b9': [[5, [null, 0, -1, 0, -1, null]]],
  '7#9': [[5, [null, 0, -1, 0, 1, null]]],
  9: [[5, [null, 0, -1, 0, 0, 0]]],
  maj9: [[5, [null, 0, -1, 1, 0, null]]],
  m9: [[5, [null, 0, -2, 0, 0, null]]],
  11: [[5, [null, 0, 0, 0, 0, 0]]],
  m11: [[5, [null, 0, 0, 0, 1, 0]]],
  13: [[6, [0, null, 0, 1, 2, 2]]],
  maj13: [[6, [0, null, 1, 1, 2, 2]]],
};

/** Một thế bấm đánh được cho hợp âm: ưu tiên thế mở, sau đó là thế chặn thấp nhất */
export function voicing(symbol) {
  if (OPEN[symbol]) return OPEN[symbol];
  const { root, quality, bass } = parseChord(symbol);
  if (bass) {
    const upper = voicing(symbol.slice(0, symbol.lastIndexOf('/')));
    // Đặt nốt trầm lên dây 6 hoặc dây 5, bỏ các dây trầm còn lại
    const near = Math.min(...upper.slice(2).filter((fret) => fret));
    const options = [0, 1].map((i) => ({ i, fret: mod(pcOf(bass) - pcAt(6 - i, 0), 12) }));
    const best = options.sort((a, b) => Math.abs(a.fret - near) - Math.abs(b.fret - near))[0];
    return upper.map((fret, i) => (i === best.i ? best.fret : i < 2 ? null : fret));
  }
  const options = MOVABLE[quality].map(([string, shape]) => {
    let base = mod(pcOf(root) - pcAt(string, 0), 12);
    if (base + Math.min(...shape.filter((fret) => fret !== null)) < 0) base += 12;
    return shape.map((fret) => (fret === null ? null : fret + base));
  });
  const top = (shape) => Math.max(...shape.filter((fret) => fret !== null));
  return options.sort((a, b) => top(a) - top(b))[0];
}

/** Thế bấm → các ô trên cần đàn */
export const cellsOf = (shape) => shape.flatMap((fret, i) => (fret === null ? [] : [{ string: 6 - i, fret }]));
export const midisOf = (shape) => cellsOf(shape).map(({ string, fret }) => midiAt(string, fret));

// Bậc La Mã

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const MAJOR = ['1', '2', '3', '4', '5', '6', '7'];

/** ii7 trong giọng C là Dm7; V7/ii là A7. Bậc luôn so với gam trưởng, nên giọng thứ viết bVI, bVII. */
export function numeralToChord(numeral, key) {
  const match = /^([b#]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(maj7|maj9|7sus4|7b9|7#5|sus4|sus2|add9|dim7|dim|aug|m7b5|6|7|9|13)?(?:\/(.+))?$/.exec(numeral);
  if (!match) throw new Error(`Bậc lạ: ${numeral}`);
  const [, accidental, roman, suffix = '', target] = match;
  const tonic = target ? parseChord(numeralToChord(target, key)).root : key;
  const plain = spell(tonic, MAJOR[ROMAN.indexOf(roman.toUpperCase())]);
  const root = accidental === 'b' ? (plain.endsWith('#') ? plain.slice(0, -1) : `${plain}b`) : accidental === '#' ? (plain.endsWith('b') ? plain.slice(0, -1) : `${plain}#`) : plain;
  const minor = roman === roman.toLowerCase();
  const quality = minor && !/^(dim|m7b5)/.test(suffix) ? `m${suffix}` : suffix;
  return simplify(root) + quality;
}
/** Giọng nhiều dấu hóa có thể sinh ra Fbb; đổi về cách viết dễ đọc */
const simplify = (root) => (parseNote(root).acc < -1 || parseNote(root).acc > 1 || ['Cb', 'Fb', 'E#', 'B#'].includes(root) ? COMMON[pcOf(root)] : root);

export const numeralLabel = (numeral) => pretty(numeral.replace('m7b5', 'ø7').replace('dim', '°').replace('aug', '+'));

/** Bảy hợp âm của một giọng trưởng */
export const DIATONIC = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'viidim'];
export const DIATONIC7 = ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viim7b5'];

// Âm giai

export const SCALES = {
  major: { name: 'Trưởng', degrees: ['1', '2', '3', '4', '5', '6', '7'] },
  minor: { name: 'Thứ tự nhiên', degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'] },
  majorPent: { name: 'Pentatonic trưởng', degrees: ['1', '2', '3', '5', '6'] },
  minorPent: { name: 'Pentatonic thứ', degrees: ['1', 'b3', '4', '5', 'b7'] },
  blues: { name: 'Blues', degrees: ['1', 'b3', '4', 'b5', '5', 'b7'] },
  majorBlues: { name: 'Blues trưởng', degrees: ['1', '2', 'b3', '3', '5', '6'] },
  dorian: { name: 'Dorian', degrees: ['1', '2', 'b3', '4', '5', '6', 'b7'] },
  mixolydian: { name: 'Mixolydian', degrees: ['1', '2', '3', '4', '5', '6', 'b7'] },
  lydian: { name: 'Lydian', degrees: ['1', '2', '3', '#4', '5', '6', '7'] },
  phrygian: { name: 'Phrygian', degrees: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'] },
  locrian: { name: 'Locrian', degrees: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'] },
};

/** Mọi ô trên cần đàn thuộc một tập bậc */
export function neckCells(root, degrees, from = 0, to = LAST_FRET) {
  const base = pcOf(root);
  const byPc = new Map(degrees.map((degree) => [mod(base + semitones(degree), 12), degree]));
  const cells = [];
  for (let string = 6; string >= 1; string--)
    for (let fret = from; fret <= to; fret++) {
      const degree = byPc.get(pcAt(string, fret));
      if (degree) cells.push({ string, fret, degree, note: spell(root, degree), midi: midiAt(string, fret) });
    }
  return cells;
}

// CAGED

/** Năm hình thế mở, mỗi hình là một hợp âm quen thuộc dời dọc cần đàn. root: cao độ gốc của hình khi ở đầu cần. */
export const FORMS = {
  C: { root: 0, rootString: 5, shapes: { '': 'x32010', m: 'x31013', 7: 'x32310', maj7: 'x32000', m7: 'x31313' } },
  A: { root: 9, rootString: 5, shapes: { '': 'x02220', m: 'x02210', 7: 'x02020', maj7: 'x02120', m7: 'x02010' } },
  G: { root: 7, rootString: 6, shapes: { '': '320003', m: '310033', 7: '320001', maj7: '320002', m7: '310031' } },
  E: { root: 4, rootString: 6, shapes: { '': '022100', m: '022000', 7: '020100', maj7: '021100', m7: '020000' } },
  D: { root: 2, rootString: 4, shapes: { '': 'xx0232', m: 'xx0231', 7: 'xx0212', maj7: 'xx0222', m7: 'xx0211' } },
};
export const FORM_IDS = ['C', 'A', 'G', 'E', 'D'];

/** Hình cần dời lên mấy ngăn để thành hợp âm gốc root */
export const formOffset = (form, root) => mod(pcOf(root) - FORMS[form].root, 12);
export const formShape = (form, quality, offset) => frets(FORMS[form].shapes[quality]).map((fret) => (fret === null ? null : fret + offset));

/** Khung ngón của âm giai quanh từng hình, tính từ ngăn gốc của hình */
const WINDOW = {
  major: { C: [0, 3], A: [-1, 3], G: [-1, 3], E: [-1, 2], D: [-1, 3] },
  minor: { C: [0, 4], A: [0, 3], G: [0, 4], E: [-1, 3], D: [0, 3] },
};

/** Âm giai nằm trong tầm tay quanh một hình CAGED, xếp từ thấp lên cao, mỗi cao độ một chỗ bấm */
export function scaleBox(form, scale, root) {
  const { degrees } = SCALES[scale];
  const [low, high] = WINDOW[degrees.includes('b3') && !degrees.includes('3') ? 'minor' : 'major'][form];
  let offset = formOffset(form, root);
  const from = Math.max(0, offset + low);
  const to = offset + high;
  const everywhere = neckCells(root, degrees, 0, LAST_FRET);
  const byMidi = new Map();
  for (const cell of everywhere.filter(({ fret }) => fret >= from && fret <= to)) if (!byMidi.has(cell.midi)) byMidi.set(cell.midi, cell);
  // Nốt rơi ra ngoài khung thì lấy chỗ bấm gần khung nhất, để gam không bị hụt giữa chừng
  const edge = [...byMidi.keys()];
  const distance = ({ fret }) => Math.max(from - fret, fret - to, 0);
  for (const cell of everywhere.filter(({ midi }) => midi > Math.min(...edge) && midi < Math.max(...edge) && !edge.includes(midi))) {
    const now = byMidi.get(cell.midi);
    if (!now || distance(cell) < distance(now)) byMidi.set(cell.midi, cell);
  }
  return [...byMidi.values()].sort((a, b) => a.midi - b.midi);
}

/** Các bậc tạo thành một gam có tên */
export const scaleNamed = (degrees) => Object.keys(SCALES).find((id) => SCALES[id].degrees.join() === degrees.join()) ?? null;
