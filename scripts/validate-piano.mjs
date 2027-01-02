// Kiểm tra dữ liệu phần Piano, chạy cùng npm run check:data
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildTimeline, parsePart, parsePitch, scoreErrors } from '../piano/lib/notation.js';

const read = (name) => JSON.parse(readFileSync(fileURLToPath(new URL(`../piano/data/${name}.json`, import.meta.url)), 'utf8'));
const [course, stages, notes, drills, rhythms, quiz, skills] = ['lessons', 'stages', 'lesson-notes', 'drills', 'rhythms', 'quiz', 'skills'].map(read);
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
  for (const skill of lesson.skills) check(skills[skill], `${where}: skills.json thiếu "${skill}"`);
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

for (const code of codes) {
  const note = notes[code];
  check(note, `lesson-notes: thiếu bài ${code}`);
  if (!note) continue;
  check(note.points.length >= 2 && note.tips.length >= 1, `lesson-notes ${code}: thiếu trọng tâm hoặc mẹo`);
  check(note.drills.length + note.rhythms.length > 0, `lesson-notes ${code}: chưa có bài luyện nào`);
  for (const id of note.drills) check(drillIds.has(id), `lesson-notes ${code}: không có drill ${id}`);
  for (const id of note.rhythms) check(rhythmIds.has(id), `lesson-notes ${code}: không có rhythm ${id}`);
}
check(Object.keys(notes).every((code) => codes.has(code)), 'lesson-notes: có mã bài lạ');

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

const contents = { stages, notes, drills, rhythms, quiz, skills };
for (const [name, content] of Object.entries(contents)) checkText(name, content);

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} lỗi dữ liệu Piano.`);
  process.exit(1);
}
console.log(`Piano: ${lessons.length} bài, ${stages.length} chặng, ${drills.length} bài luyện ngón, ${rhythms.length} bài tiết tấu, ${quiz.length} câu trắc nghiệm. Không có lỗi.`);
