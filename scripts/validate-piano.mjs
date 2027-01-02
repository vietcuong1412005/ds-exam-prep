// Kiểm tra dữ liệu phần Piano, chạy cùng npm run check:data
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beatsPerMeasure, buildTimeline, parsePart, parsePitch, scoreErrors } from '../piano/lib/notation.js';

const read = (name) => JSON.parse(readFileSync(fileURLToPath(new URL(`../piano/data/${name}.json`, import.meta.url)), 'utf8'));
const [course, stages, path, videos, drills, rhythms, quiz] = ['lessons', 'stages', 'path', 'videos', 'drills', 'rhythms', 'quiz'].map(read);
const errors = [];
const check = (ok, message) => ok || errors.push(message);

function checkText(where, value) {
  if (typeof value === 'string') {
    check(value.trim() !== '', `${where}: chuỗi rỗng`);
    check(value === value.normalize('NFC'), `${where}: tiếng Việt chưa ở dạng NFC`);
    check(!/[\uFFFD\uE000-\uF8FF\u200B-\u200F\uFEFF\u0000-\u001F]/.test(value), `${where}: có ký tự lạ`);
    check((value.match(/\*\*/g) ?? []).length % 2 === 0, `${where}: dấu ** chưa đóng`);
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) checkText(`${where}.${key}`, child);
  }
}
function checkScore(where, score) {
  check(Math.abs(score.keySig ?? 0) <= 7, `${where}: keySig sai`);
  const found = scoreErrors(score);
  found.forEach((error) => errors.push(`${where}: ${error}`));
  if (found.length) return;
  for (const { notes: pressed } of buildTimeline(score).events)
    for (const note of pressed) check(note.midi >= 33 && note.midi <= 84, `${where}: ${note.name} ngoài phạm vi đàn ảo (A1–C6)`);
}
/** Trả về tập id, báo lỗi nếu trùng */
function unique(where, list) {
  const ids = new Set(list);
  check(ids.size === list.length, `${where}: trùng id`);
  return ids;
}

const { lessons } = course;
const stageIds = unique('stages', stages.map((stage) => stage.id));
check(course.modules.every((module, i) => module.id === stages[i]?.id), 'stages.json: thứ tự chặng khác lessons.json');
check(lessons.length === 63, `lessons.json: có ${lessons.length} bài, cần 63`);
const codes = unique('lessons', lessons.map((lesson) => lesson.lessonCode));
lessons.forEach((lesson, i) => {
  const where = `lessons ${lesson.lessonCode}`;
  check(lesson.order === i + 1, `${where}: sai order`);
  check(stageIds.has(lesson.moduleId), `${where}: moduleId lạ`);
  check(lesson.embedUrl.endsWith(`/embed/${lesson.videoId}`), `${where}: embedUrl không khớp videoId`);
  check(['treble', 'bass', 'grand'].includes(lesson.practiceConfig.clef), `${where}: clef lạ`);
  for (const name of lesson.practiceConfig.notes) parsePitch(name);
});

const drillIds = unique('drills', drills.map((drill) => drill.id));
for (const drill of drills) {
  const where = `drills ${drill.id}`;
  check(stageIds.has(drill.stage), `${where}: chặng lạ`);
  check(drill.bpm >= 40 && drill.bpm <= 160, `${where}: bpm ngoài 40–160`);
  checkScore(where, drill);
}
const rhythmIds = unique('rhythms', rhythms.map((rhythm) => rhythm.id));
for (const rhythm of rhythms) {
  const where = `rhythms ${rhythm.id}`;
  check(stageIds.has(rhythm.stage), `${where}: chặng lạ`);
  checkScore(where, { rh: rhythm.part, time: rhythm.time, pickup: rhythm.pickup });
  check(parsePart(rhythm.part, 'rh').flat().every((token) => token.pitches.every((pitch) => pitch.name === 'B4')), `${where}: tiết tấu phải viết bằng B4`);
}

for (const stage of stages) {
  check(drills.some((drill) => drill.stage === stage.id), `stages ${stage.id}: chưa có bài luyện ngón`);
  check(stage.refs.every((ref) => ['omt', 'beyer', 'czerny'].includes(ref.book) && ref.page > 0), `stages ${stage.id}: refs sai`);
  for (const section of stage.sections) {
    const where = `stages ${stage.id} "${section.title}"`;
    if (section.example) checkScore(where, section.example);
    section.keys?.notes.forEach(parsePitch);
    if (section.table) check(section.table.rows.every((row) => row.length === section.table.head.length), `${where}: bảng lệch cột`);
  }
}

unique('quiz', quiz.map((question) => question.id));
for (const question of quiz) {
  const where = `quiz ${question.id}`;
  check(stageIds.has(question.stage), `${where}: chặng lạ`);
  check(question.options.length === 4 && new Set(question.options).size === 4, `${where}: cần 4 lựa chọn khác nhau`);
  check(Number.isInteger(question.answer) && question.options[question.answer] !== undefined, `${where}: đáp án sai vị trí`);
  if (question.example) checkScore(where, question.example);
}
for (const id of stageIds) check(quiz.filter((question) => question.stage === id).length >= 10, `quiz: chặng ${id} có ít hơn 10 câu`);

// Lộ trình: mỗi loại mô phỏng kiểm tra config của mình, để bài nào cũng làm được tới cùng
const quizIds = new Set(quiz.map((question) => question.id));
const midi = (name) => parsePitch(name).midi;
const white = (name) => parsePitch(name).acc === 0;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const beatsOf = (text) => parsePart(text, 'x')[0][0].beats;
const fullDrill = (id) => drills.find((drill) => drill.id === id);
const METERS = ['2/4', '3/4', '4/4'];
const PATTERNS = ['block', 'waltz', 'broken', 'alberti'];
const SIMS = {
  keys(c, ok) {
    ok(white(c.low) && white(c.high), 'low và high phải là phím trắng');
    for (const task of c.tasks) ok(task.hint && task.find.every((name) => midi(name) >= midi(c.low) && midi(name) <= midi(c.high)), `"${task.ask}" có phím ngoài đàn hoặc thiếu gợi ý`);
  },
  staff(c, ok) {
    const step = (name) => parsePitch(name).step;
    const inside = (name) => step(name) >= step(c.low) && step(name) <= step(c.high);
    ok(['treble', 'bass', 'grand'].includes(c.clef), 'clef lạ');
    ok([c.start, ...(c.anchors ?? []), ...(c.from ? [c.from] : [])].every(inside), 'nốt ngoài khuông');
    for (const task of c.tasks) {
      ok(Boolean(task.note) !== Boolean(task.interval), `"${task.ask}" cần đúng một trong note, interval`);
      if (task.note) ok(inside(task.note) && (c.accidentals || white(task.note)), `"${task.ask}" không kéo tới được`);
      if (task.interval) ok(c.from && step(c.from) + task.interval - 1 <= step(c.high), `"${task.ask}" vượt khuông`);
    }
  },
  read(c, ok) {
    ok(['treble', 'bass', 'grand'].includes(c.clef) && c.hint, 'clef lạ hoặc thiếu gợi ý');
    ok(c.notes.every((name, i) => white(name) && name !== c.notes[i - 1]), 'nốt lặp liền nhau hoặc có dấu hóa');
  },
  hand(c, ok) {
    ok(c.keys.length === 5 && c.tasks.every((task) => task.fingers.every((finger) => finger >= 1 && finger <= 5)), 'số ngón sai');
    c.keys.forEach(midi);
    ok(c.hand === 'rh' ? midi(c.keys[0]) < midi(c.keys[4]) : midi(c.keys[0]) > midi(c.keys[4]), 'thứ tự phím không khớp với tay');
  },
  mirror: (c, ok) => ok(c.tasks.every((task) => ['mirror', 'parallel'].includes(task.mode)), 'mode lạ'),
  walk(c, ok) {
    c.notes.forEach(midi);
    ok(c.notes.length === c.fingers.length && c.fingers.every((finger) => finger >= 1 && finger <= 5), 'số ngón không khớp số nốt');
    ok((c.shifts ?? []).every((at) => at > 0 && at < c.notes.length), 'shifts sai');
  },
  chord: (c, ok) => ok(c.tasks.every((task) => /^[A-G]$/.test(task.root) && ['major', 'minor'].includes(task.quality)), 'hợp âm lạ'),
  moves(c, ok) {
    for (const chord of c.chords) ok(chord.notes.length === chord.fingers.length && chord.notes.every((name, i) => i === 0 || midi(name) > midi(chord.notes[i - 1])), `${chord.name}: nốt phải xếp từ thấp lên cao và đủ số ngón`);
    ok(c.path.every((i, k) => c.chords[i] && i !== c.path[k - 1]), 'path sai');
  },
  fill(c, ok) {
    const full = beatsPerMeasure(c.time);
    for (const task of c.tasks) ok(sum(task.use.map(beatsOf)) === full && task.use.every((block) => c.blocks.includes(block)), `"${task.ask}" không vừa ô nhịp hoặc dùng khối không có`);
  },
  pulse: (c, ok) => ok([...c.meters, ...c.guess].every((meter) => METERS.includes(meter)) && c.guess.every((meter) => c.meters.includes(meter)), 'nhịp lạ'),
  grid(c, ok) {
    const cells = c.beats * c.split;
    ok([2, 3, 4].includes(c.split), 'split lạ');
    let before = [...c.start];
    for (const { ask, on } of c.tasks) {
      ok(new Set(on).size === on.length && on.every((cell) => cell >= 0 && cell < cells), `"${ask}" có ô ngoài lưới`);
      ok([...on].sort().join() !== [...before].sort().join(), `"${ask}" đã đúng sẵn từ trước`);
      before = on;
    }
  },
  length(c, ok) {
    const ways = [4, 2, 1, 0.5].flatMap((base) => [['dot', base * 1.5], ...(c.tie ? [['tie', base + 1], ['tie', base + 0.5]] : [])]);
    for (const task of c.tasks) ok(ways.some(([way, beats]) => way === task.with && beats === task.beats), `"${task.ask}" không tạo được`);
  },
  scale: (c, ok) => ok(c.tasks.every((task) => midi(task.root) >= 60 && midi(task.root) <= 71), 'nốt gốc phải trong quãng tám Đô 4'),
  touch(c, ok) {
    ok(c.notes.every((name, i) => midi(name) !== midi(c.notes[i - 1] ?? 'C0')) && c.tasks.every((task) => ['legato', 'staccato'].includes(task.touch)), 'nốt lặp hoặc kiểu chạm lạ');
  },
  pattern: (c, ok) => ok([...c.patterns, ...c.guess].every((name) => PATTERNS.includes(name)) && c.guess.every((name) => c.patterns.includes(name)), 'kiểu đệm lạ'),
  form(c, ok) {
    const drill = fullDrill(c.drill);
    if (!drill) return ok(false, `không có drill ${c.drill}`);
    const { events, length } = buildTimeline(drill);
    ok(!drill.repeat && c.phrases[0].from === 0 && c.phrases.at(-1).to === length, 'các câu chưa phủ hết bài');
    ok(c.phrases.every((phrase, i) => i === 0 || phrase.from === c.phrases[i - 1].to), 'các câu không liền nhau');
    const tune = ({ from, to }) => events.filter((event) => event.beat >= from && event.beat < to).map((event) => `${event.beat - from}:${event.notes.map((note) => note.midi)}`).join(' ');
    for (const task of c.tasks) {
      ok(task.pick.every((i) => c.phrases[i]), `"${task.ask}" chọn câu không có`);
      if (/giống hệt nhau$/.test(task.ask) && !/gần như/.test(task.ask)) ok(new Set(task.pick.map((i) => tune(c.phrases[i]))).size === 1, `"${task.ask}" nhưng các câu không giống hệt`);
    }
  },
  balance: (c, ok) => ok(fullDrill(c.drill)?.rh && fullDrill(c.drill)?.lh && c.tasks.every((task) => ['rh', 'lh'].includes(task.louder)), 'cần bài hai tay'),
  shape: (c, ok) => ok(c.notes.length >= 6 && c.notes.every((name) => midi(name)) && c.tasks.every((task) => ['up', 'down', 'arch'].includes(task.shape)), 'config sai'),
  route: (c, ok) => ok(c.tasks.every((task) => task.bars.length <= 4 && task.order.every((i) => task.bars[i])), 'order có ô nhịp không tồn tại'),
};
const lessonIds = unique('path', path.map((lesson) => lesson.id));
path.forEach((lesson, i) => {
  const where = `path bài ${i + 1} (${lesson.id})`;
  check(stageIds.has(lesson.stage), `${where}: chặng lạ`);
  check(i === 0 || stages.findIndex((stage) => stage.id === lesson.stage) >= stages.findIndex((stage) => stage.id === path[i - 1].stage), `${where}: chặng không theo thứ tự`);
  check(lesson.steps.length >= 2 && lesson.steps.length <= 7 && lesson.recap.length > 0, `${where}: số bước hoặc phần chốt lại không hợp lý`);
  check(lesson.steps.some((step) => step.sim), `${where}: chưa có mô phỏng nào`);
  lesson.steps.forEach((step, k) => {
    const at = `${where} bước ${k + 1}`;
    check(['sim', 'drill', 'rhythm', 'quiz'].filter((kind) => step[kind]).length === 1, `${at}: cần đúng một trong sim, drill, rhythm, quiz`);
    if (step.sim) {
      check(SIMS[step.sim], `${at}: mô phỏng lạ "${step.sim}"`);
      if (SIMS[step.sim]) SIMS[step.sim](step.config, (ok, message) => check(ok, `${at}: ${message}`));
    }
    if (step.drill) check(drillIds.has(step.drill), `${at}: không có drill ${step.drill}`);
    if (step.rhythm) check(rhythmIds.has(step.rhythm), `${at}: không có rhythm ${step.rhythm}`);
    for (const id of step.quiz ?? []) check(quizIds.has(id), `${at}: không có câu hỏi ${id}`);
  });
  for (const id of lesson.more ?? []) check(drillIds.has(id), `${where}: không có drill ${id}`);
});
for (const id of stageIds) check(path.some((lesson) => lesson.stage === id), `path: chặng ${id} chưa có bài`);

check(videos.map((video) => video.code).join() === lessons.map((lesson) => lesson.lessonCode).join(), 'videos.json phải có đủ 63 mã, đúng thứ tự lessons.json');
for (const video of videos) {
  check(['watch', 'song', 'skip'].includes(video.use), `videos ${video.code}: use lạ`);
  check(lessonIds.has(video.lesson), `videos ${video.code}: không có bài ${video.lesson}`);
  check((video.use === 'watch') === Boolean(video.why), `videos ${video.code}: video nên xem phải có lý do, video khác thì không`);
}

const contents = { stages, path, videos, drills, rhythms, quiz };
for (const [name, content] of Object.entries(contents)) checkText(name, content);

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} lỗi dữ liệu Piano.`);
  process.exit(1);
}
console.log(`Piano: ${path.length} bài học, ${path.reduce((total, lesson) => total + lesson.steps.length, 0)} bước, ${lessons.length} video, ${stages.length} chặng, ${drills.length} bài luyện ngón, ${rhythms.length} bài tiết tấu, ${quiz.length} câu trắc nghiệm. Không có lỗi.`);
