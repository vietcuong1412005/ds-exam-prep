// Kiểm tra dữ liệu phần Guitar, chạy cùng npm run check:data
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cellsOf, COMMON, FORM_IDS, FORMS, formOffset, LAST_FRET, midiAt, neckCells, numeralToChord, parseChord, parseNote, pcAt, pcOf, scaleBox, SCALES, semitones, spell, voicing } from '../guitar/lib/theory.js';

const read = (name) => JSON.parse(readFileSync(fileURLToPath(new URL(`../guitar/data/${name}.json`, import.meta.url)), 'utf8'));
const [resources, stages, path, patterns, schemas, quiz, notes] = ['resources', 'stages', 'path', 'patterns', 'schemas', 'quiz', 'notes'].map(read);
const errors = [];
const check = (ok, message) => ok || errors.push(message);

function checkText(where, value) {
  if (typeof value === 'string') {
    check(value === value.normalize('NFC'), `${where}: tiếng Việt chưa ở dạng NFC`);
    check(!/[\uFFFD\uE000-\uF8FF\u200B-\u200F\uFEFF\u0000-\u001F]/.test(value), `${where}: có ký tự lạ`);
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) checkText(`${where}.${key}`, child);
  }
}
/** Trả về tập id, báo lỗi nếu trùng */
function unique(where, list) {
  const ids = new Set(list);
  check(ids.size === list.length, `${where}: trùng id`);
  return ids;
}
/** Hợp âm đọc được, và thế bấm chỉ gồm nốt của hợp âm (cộng nốt trầm sau dấu gạch) */
function checkChord(where, symbol) {
  let chord;
  try {
    chord = parseChord(symbol);
  } catch (error) {
    return errors.push(`${where}: ${error.message}`);
  }
  const allowed = new Set(chord.notes.map(pcOf));
  if (chord.bass) allowed.add(pcOf(chord.bass));
  const cells = cellsOf(voicing(symbol));
  check(cells.length >= 3 && cells.every(({ string, fret }) => fret >= 0 && fret <= LAST_FRET && allowed.has(pcAt(string, fret))), `${where}: thế bấm ${symbol} có nốt lạ`);
  check(pcAt(cells[0].string, cells[0].fret) === pcOf(chord.bass ?? chord.root), `${where}: nốt trầm của ${symbol} sai`);
}
const isBpm = (bpm) => bpm >= 40 && bpm <= 160;

// Tài liệu gốc và các chặng
const moduleIds = resources.modules.map(({ id }) => id);
unique('resources', moduleIds);
const videoIds = unique('resources video', resources.modules.flatMap(({ videos }) => videos.map(({ videoId }) => videoId)));
for (const module of resources.modules) {
  module.videos.forEach((video, i) => {
    const where = `resources ${module.id} video ${i + 1}`;
    check(video.order === i + 1, `${where}: sai order`);
    check(video.embedUrl === `https://www.youtube.com/embed/${video.videoId}`, `${where}: embedUrl không khớp videoId`);
    check(video.youtubeUrl === `https://www.youtube.com/watch?v=${video.videoId}`, `${where}: youtubeUrl không khớp videoId`);
  });
  for (const { url } of module.webLinks) check(new URL(url).protocol === 'https:', `resources ${module.id}: link ${url} không phải https`);
}
check(stages.length === 6 && stages.every(({ id }, i) => id === moduleIds[i]), 'stages.json: phải có 6 chặng, cùng thứ tự với resources.json');
const patternIds = unique('patterns', patterns.map(({ id }) => id));
unique('stages việc tập', stages.flatMap(({ tasks }) => tasks.map(({ id }) => id)));
for (const stage of stages) {
  check(stage.books.length === resources.modules.find(({ id }) => id === stage.id)?.localPdfs.length, `stages ${stage.id}: books phải khớp từng file trong localPdfs`);
  check(stage.tasks.length >= 4, `stages ${stage.id}: ít hơn 4 việc tập`);
  for (const task of stage.tasks) {
    if (task.bpm !== undefined) check(isBpm(task.bpm), `${task.id}: bpm ngoài 40–160`);
    const [room, item] = (task.tool ?? 'can-dan').split('/');
    check(['can-dan', 'tay-phai', 'cam-am'].includes(room) && (room !== 'tay-phai' || patternIds.has(item)), `${task.id}: tool lạ`);
  }
}

// Mẫu rải
for (let id = 1; id <= 20; id++) check(patternIds.has(String(id)), `patterns.json: thiếu mẫu Giuliani số ${id}`);
const HOME = { i: [3], m: [2], a: [1], p: [4, 5, 6] };
function checkToken(where, token, chord) {
  const [finger, string] = [token[0], Number(token[1])];
  check(HOME[finger]?.includes(string), `${where}: ${token} sai dây của ngón`);
  check(voicing(chord)[6 - string] !== null, `${where}: ${token} gảy vào dây câm của ${chord}`);
}
for (const pattern of patterns) {
  const where = `patterns ${pattern.id}`;
  check([1, 2, 3, 4].includes(pattern.split), `${where}: split lạ`);
  check(pattern.C.length === pattern.G7.length, `${where}: hai hợp âm lệch số bước`);
  check((4 * pattern.split) % pattern.C.length === 0, `${where}: không lấp đầy ô nhịp 4/4`);
  for (const chord of ['C', 'G7']) {
    for (const step of pattern[chord]) {
      check(new Set(step).size === step.length, `${where}: trùng ngón trong một bước`);
      for (const token of step) checkToken(where, token, chord);
    }
  }
}

// Vòng hợp âm: phải đánh được ở mọi giọng, vì người học đổi giọng được
const schemaIds = unique('schemas', schemas.map(({ id }) => id));
for (const schema of schemas) {
  check(COMMON.includes(schema.key), `schemas ${schema.id}: giọng lạ`);
  for (const key of COMMON) for (const numeral of schema.numerals) checkChord(`schemas ${schema.id} giọng ${key}`, numeralToChord(numeral, key));
}

// Câu hỏi
const topicIds = unique('quiz topics', quiz.topics.map(({ id }) => id));
const quizIds = unique('quiz', quiz.questions.map(({ id }) => id));
for (const question of quiz.questions) {
  const where = `quiz ${question.id}`;
  check(topicIds.has(question.topic), `${where}: chủ đề lạ`);
  check(question.options.length === 4 && new Set(question.options).size === 4, `${where}: cần 4 lựa chọn khác nhau`);
  check(Number.isInteger(question.answer) && question.options[question.answer] !== undefined, `${where}: đáp án sai vị trí`);
  check(question.explain && question.source, `${where}: thiếu lời giải hoặc nguồn`);
  for (const chord of question.play ?? []) checkChord(where, chord);
}
for (const id of topicIds) check(quiz.questions.filter(({ topic }) => topic === id).length >= 10, `quiz: chủ đề ${id} có ít hơn 10 câu`);

// Sổ tay
unique('notes', notes.map(({ id }) => id));
const plain = (note) => note.replace(/♯/g, '#').replace(/𝄫/g, 'bb').replace(/♭/g, 'b');
for (const group of notes)
  for (const { id, table, schemas: list } of group.sections) {
    const where = `notes ${group.id}/${id}`;
    for (const schema of list ?? []) check(schemaIds.has(schema), `${where}: không có vòng ${schema}`);
    if (!table) continue;
    for (const row of table.rows) {
      check(row.length === table.head.length, `${where}: bảng lệch cột`);
      if (table.play === undefined) continue;
      const symbol = row[table.play];
      checkChord(where, symbol);
      const { degrees, notes: names } = parseChord(symbol);
      table.head.forEach((head, i) => {
        if (head === 'Các bậc') check(plain(row[i]) === degrees.join(' '), `${where}: bậc của ${symbol} phải là ${degrees.join(' ')}`);
        if (head === 'Nốt' && !symbol.includes('/')) check(plain(row[i]).split(',')[0] === names.join(' '), `${where}: nốt của ${symbol} phải là ${names.join(' ')}`);
      });
    }
  }

// Lộ trình: mỗi loại mô phỏng kiểm tra config của mình, để bài nào cũng làm được tới cùng
const EAR = new Set([...Array.from({ length: 12 }, (_, i) => `i${i + 1}`), ...['maj', 'm', 'dim', 'aug', 'sus4', '7', 'maj7', 'm7', 'm7b5', 'dim7'].map((id) => `c${id}`)]);
const pairs = [['1'], ['b2', '2'], ['b3', '3'], ['4', '#4'], ['b5', '5'], ['b6', '6'], ['b7', '7']];
const sameSet = (a = [], b = []) => a.length === b.length && a.every((item) => b.includes(item));

const SIMS = {
  chord(where, { root, parts, sus, tasks }) {
    for (const { target } of tasks) {
      const { degrees } = parseChord(target);
      check(target.startsWith(root), `${where}: ${target} khác gốc ${root}`);
      const [, third, fifth, ...rest] = degrees;
      check(third === '3' || (third === 'b3' && parts.includes('3')) || (sus && ['2', '4'].includes(third)), `${where}: không chỉnh được bậc 3 của ${target}`);
      check(fifth === '5' || parts.includes('5'), `${where}: không chỉnh được bậc 5 của ${target}`);
      for (const degree of rest) check(parts.includes(['b7', '7', 'bb7'].includes(degree) ? '7' : '9'), `${where}: không có tầng cho bậc ${degree} của ${target}`);
    }
  },
  key(where, { key, tasks }) {
    check(COMMON.includes(key), `${where}: giọng lạ`);
    for (const { pick } of tasks) check(pick.length && pick.every((i) => i >= 0 && i <= 6), `${where}: pick sai`);
  },
  find(where, { from = 0, to, root, chord, box, tasks }) {
    for (const task of tasks) {
      const shape = task.chord ?? chord;
      const field = shape ? cellsOf(voicing(shape)) : box ? scaleBox(box.form, box.scale, root) : neckCells('C', ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'], from, to);
      const base = root ?? (shape ? parseChord(shape).root : 'C');
      const goal = field.filter(({ string, fret }) => {
        if (fret < from || fret > to || (task.strings && !task.strings.includes(string))) return false;
        if (task.pitch) return midiAt(string, fret) === parseNote(task.pitch).midi - 12;
        if (task.note) return pcAt(string, fret) === pcOf(task.note);
        return pcAt(string, fret) === (pcOf(base) + semitones(task.degree)) % 12;
      });
      check(goal.length > 0, `${where}: "${task.ask}" không có ô nào đúng`);
      check(!task.all || goal.length > 1, `${where}: "${task.ask}" chỉ có một chỗ mà lại đòi tìm đủ`);
      if (shape && task.degree) check(parseChord(shape).degrees.includes(task.degree), `${where}: ${shape} không có bậc ${task.degree}`);
      if (shape) checkChord(where, shape);
    }
  },
  loop: (where, { schemas: list }) => list.forEach((id) => check(schemaIds.has(id), `${where}: không có vòng ${id}`)),
  guess(where, { schemas: list, need }) {
    SIMS.loop(where, { schemas: list });
    check(list.length >= 2 && need >= 1, `${where}: cần ít nhất 2 vòng để đoán`);
    unique(where, list.map((id) => schemas.find((schema) => schema.id === id)?.numerals.join()));
  },
  order(where, { key, palette, tasks }) {
    for (const numeral of palette) checkChord(where, numeralToChord(numeral, key));
    for (const { target, given = [] } of tasks) {
      check(target.every((numeral) => palette.includes(numeral)), `${where}: bảng chọn thiếu hợp âm của đáp án`);
      check(given.length < target.length, `${where}: không còn ô trống`);
    }
  },
  mode(where, { start, tasks }) {
    let before = start;
    for (const { target } of tasks) {
      check(SCALES[target]?.degrees.length === 7 && SCALES[target].degrees.every((degree, i) => pairs[i].includes(degree)), `${where}: không dựng được ${target}`);
      check(target !== before, `${where}: ${target} đã có sẵn`);
      before = target;
    }
  },
  guide(where, { from, to, steps }) {
    for (const { chord, voices, bass } of steps) {
      checkChord(where, chord);
      const { root } = parseChord(chord);
      check(voices.length === steps[0].voices.length, `${where}: ${chord} lệch số giọng`);
      for (const [string, fret, degree, note] of voices) {
        check(fret >= from && fret <= to, `${where}: ${note} nằm ngoài hình`);
        check(pcAt(string, fret) === pcOf(note), `${where}: dây ${string} ngăn ${fret} không phải ${note}`);
        check(spell(root, degree) === note, `${where}: bậc ${degree} của ${chord} không phải ${note}`);
      }
      if (bass) check(pcAt(...bass) === pcOf(root), `${where}: nốt trầm của ${chord} sai`);
    }
    steps.slice(1).forEach(({ voices }, i) => voices.forEach(([string, fret], k) => check(string === steps[i].voices[k][0] && Math.abs(fret - steps[i].voices[k][1]) <= 2, `${where}: giọng ${k + 1} đổi dây hoặc nhảy xa`)));
  },
  sub(where, { tasks }) {
    for (const { before, from, to, answer } of tasks) {
      [before, from, to, answer].forEach((chord) => checkChord(where, chord));
      check((pcOf(parseChord(answer).root) - pcOf(parseChord(from).root) + 12) % 12 === 6 && parseChord(answer).quality === '7', `${where}: ${answer} không phải hợp âm thay của ${from}`);
      check((pcOf(parseChord(to).root) - pcOf(parseChord(from).root) + 12) % 12 === 5, `${where}: ${from} không về ${to}`);
    }
  },
  hand: (where, { tasks }) => tasks.forEach(({ chord, seq }) => seq.forEach((token) => checkToken(where, token, chord))),
  pattern(where, { pattern, bpm }) {
    check(patternIds.has(pattern), `${where}: không có mẫu ${pattern}`);
    check(isBpm(bpm), `${where}: bpm ngoài 40–160`);
  },
  caged(where, { quality = '', tasks }) {
    let now = { form: 'C', offset: 0 };
    for (const { root, form, hint } of tasks) {
      const offset = formOffset(form, root);
      check(FORM_IDS.includes(form) && FORMS[form].shapes[quality], `${where}: hình lạ`);
      check(!(now.form === form && now.offset === offset), `${where}: hình ${form} đã ở đúng chỗ ${root}`);
      const said = /(\d+) ngăn/.exec(hint);
      if (said) check(Number(said[1]) === offset, `${where}: gợi ý ghi ${said[1]} ngăn, đúng ra là ${offset}`);
      now = { form, offset };
    }
  },
  box(where, { root, scale, tasks }) {
    for (const { form } of tasks) {
      const box = scaleBox(form, scale, root);
      const first = box.findIndex(({ degree }) => degree === '1');
      const size = SCALES[scale].degrees.length + 1;
      check(first >= 0 && box.length >= first + size && box[first + size - 1].degree === '1', `${where}: khung ${form} không đủ một quãng tám`);
    }
  },
  jam(where, { key, numerals, style, bpm, scale, form, need }) {
    const box = scaleBox(form, scale, key);
    check(['pop', 'swing', 'blues', 'hold', 'bossa'].includes(style) && isBpm(bpm) && need >= 1, `${where}: style, bpm hoặc need sai`);
    for (const numeral of numerals) {
      const chord = numeralToChord(numeral, key);
      checkChord(where, chord);
      const tones = parseChord(chord).notes.map(pcOf);
      check(box.filter(({ midi }) => tones.includes(midi % 12)).length >= 2, `${where}: khung có quá ít nốt của ${chord}`);
    }
  },
  grid(where, { beats, split, bpm, chords, rows, start, tasks }) {
    check(isBpm(bpm) && [2, 3, 4].includes(split), `${where}: bpm hoặc split sai`);
    chords.forEach((chord) => checkChord(where, chord));
    const ids = unique(where, rows.map(({ id }) => id));
    for (const row of rows) for (const note of row.notes ?? []) check(parseNote(note).midi !== null, `${where}: ${note} thiếu quãng tám`);
    let before = start;
    for (const on of [start, ...tasks.map((task) => task.on)]) for (const [id, cells] of Object.entries(on)) check(ids.has(id) && cells.every((cell) => cell >= 0 && cell < beats * split), `${where}: ô ngoài lưới hoặc hàng lạ`);
    for (const { ask, on } of tasks) {
      check(rows.some(({ id }) => !sameSet(before[id], on[id])), `${where}: "${ask}" đã xong sẵn`);
      before = on;
    }
  },
  swing: (where, { need }) => check(need >= 1, `${where}: need sai`),
  ear: (where, { items, need }) => check(items.length >= 2 && items.every((id) => EAR.has(id)) && need >= 1, `${where}: danh sách âm sai`),
};

unique('path', path.map(({ id }) => id));
check(path.every(({ stage }, i) => i === 0 || moduleIds.indexOf(stage) >= moduleIds.indexOf(path[i - 1].stage)), 'path.json: bài không theo thứ tự chặng');
for (const id of moduleIds) check(path.some(({ stage }) => stage === id), `path.json: chặng ${id} chưa có bài`);
for (const lesson of path) {
  const where = `path ${lesson.id}`;
  check(moduleIds.includes(lesson.stage), `${where}: chặng lạ`);
  check(lesson.title && lesson.goal && lesson.recap.length > 0, `${where}: thiếu tên, mục tiêu hoặc phần chốt lại`);
  check(lesson.steps.some(({ sim }) => sim), `${where}: cần ít nhất một mô phỏng`);
  if (lesson.video) check(videoIds.has(lesson.video), `${where}: video lạ`);
  lesson.steps.forEach((step, i) => {
    const at = `${where} bước ${i + 1}`;
    check(step.title, `${at}: thiếu tên bước`);
    check(Boolean(step.sim) !== Boolean(step.quiz), `${at}: cần đúng một trong sim và quiz`);
    if (step.quiz) check(step.quiz.length > 0 && step.quiz.every((id) => quizIds.has(id)), `${at}: câu hỏi lạ`);
    if (!step.sim) return;
    if (!SIMS[step.sim]) return errors.push(`${at}: mô phỏng lạ "${step.sim}"`);
    try {
      SIMS[step.sim](at, step.config);
      step.config.tasks?.forEach(({ ask, hint, before }) => check(before || (ask && hint), `${at}: nhiệm vụ thiếu câu hỏi hoặc gợi ý`));
    } catch (error) {
      errors.push(`${at}: ${error.message}`);
    }
  });
}

Object.entries({ resources, stages, path, patterns, schemas, quiz, notes }).forEach(([name, data]) => checkText(name, data));

if (errors.length) {
  console.error(`Phần Guitar có ${errors.length} lỗi:\n- ${[...new Set(errors)].join('\n- ')}`);
  process.exit(1);
}
console.log(`Guitar: ${stages.length} chặng, ${path.length} bài với ${path.reduce((total, { steps }) => total + steps.length, 0)} bước, ${patterns.length} mẫu rải, ${schemas.length} vòng hợp âm, ${quiz.questions.length} câu hỏi.`);
