// Kiểm tra dữ liệu Luyện đề: npm run check:data
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mentions } from '../src/utils/vivaMatch.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const errors = [];
const check = (ok, message) => ok || errors.push(message);
const LEVELS = ['basic', 'medium', 'advanced'];

function checkText(where, value) {
  if (typeof value === 'string') {
    check(value.trim() !== '', `${where}: chuỗi rỗng`);
    check(value === value.normalize('NFC'), `${where}: tiếng Việt chưa ở dạng NFC`);
    // Ký tự lỗi font, ký tự ẩn, ký tự điều khiển (trừ xuống dòng và tab)
    check(!/[\uFFFD\uE000-\uF8FF\u200B-\u200F\uFEFF\u0000-\u0008\u000B-\u001F]/.test(value), `${where}: có ký tự lạ`);
    check((value.match(/```/g) ?? []).length % 2 === 0, `${where}: khối \`\`\` chưa đóng`);
    // Không đưa dữ liệu cá nhân của sinh viên vào web
    check(!/\b20[12]\d{5}\b/.test(value), `${where}: có chuỗi giống mã số sinh viên`);
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) checkText(`${where}.${key}`, child);
  }
}

// Trắc nghiệm
const quizDir = join(root, 'src/data/quiz');
const deckIds = new Set();
const questionIds = new Set();
const knowledge = JSON.parse(readFileSync(join(root, 'src/data/knowledge.json'), 'utf8'));
const knowledgeTopics = new Set(knowledge.map((entry) => entry.topic));
check(knowledgeTopics.size === knowledge.length, 'knowledge.json: trùng topic');
checkText('knowledge.json', knowledge);
for (const file of readdirSync(quizDir).filter((name) => name.endsWith('.json'))) {
  const { deck, questions } = JSON.parse(readFileSync(join(quizDir, file), 'utf8'));
  check(deck?.id && deck.title, `${file}: thiếu deck.id hoặc deck.title`);
  check(!deckIds.has(deck.id), `${file}: trùng deck.id ${deck.id}`);
  check(['quiz', 'slide', 'other'].includes(deck.group), `${file}: deck.group không hợp lệ`);
  deckIds.add(deck.id);
  checkText(file, deck);
  for (const q of questions) {
    const where = `${file} > ${q.id}`;
    check(!questionIds.has(q.id), `${where}: trùng id`);
    questionIds.add(q.id);
    check(q.deckId === deck.id, `${where}: deckId không khớp`);
    for (const field of ['source', 'topic', 'question', 'explanation']) check(q[field], `${where}: thiếu ${field}`);
    check(['theory', 'code'].includes(q.type), `${where}: type không hợp lệ`);
    check(q.chapter === undefined || (Number.isInteger(q.chapter) && q.chapter >= 1 && q.chapter <= 6), `${where}: chapter phải từ 1 đến 6`);
    check(LEVELS.includes(q.level), `${where}: level không hợp lệ`);
    check(knowledgeTopics.has(q.topic), `${where}: chủ đề "${q.topic}" chưa có trong knowledge.json`);
    const keys = q.options.map((o) => o.key);
    check(keys.length >= 2 && new Set(keys).size === keys.length, `${where}: phương án thiếu hoặc trùng key`);
    check(keys.includes(q.correctKey), `${where}: correctKey không có trong options`);
    checkText(where, q);
  }
}

// Quiz lý thuyết: mỗi mục trong cheatsheet.json và bảng Big-O có một quiz
const theory = JSON.parse(readFileSync(join(root, 'src/data/theory-quiz.json'), 'utf8'));
const cheatsheet = JSON.parse(readFileSync(join(root, 'src/data/cheatsheet.json'), 'utf8'));
const theoryIds = ['overview', ...[...cheatsheet.dataStructures, ...cheatsheet.sortingAlgorithms, ...cheatsheet.quickFormulas].map((t) => t.id)];
check([...theoryIds].sort().join() === theory.map((t) => t.topicId).sort().join(), 'theory-quiz.json: thiếu, thừa hoặc trùng mục lý thuyết');
checkText('theory-quiz.json', theory);
let theoryCount = 0;
for (const q of theory.flatMap((t) => t.questions)) {
  const where = `theory-quiz.json > ${q.id}`;
  theoryCount++;
  check(!questionIds.has(q.id), `${where}: trùng id`);
  questionIds.add(q.id);
  check(knowledgeTopics.has(q.topic), `${where}: chủ đề "${q.topic}" chưa có trong knowledge.json`);
  check(q.options.map((o) => o.key).join('') === 'ABCD' && new Set(q.options.map((o) => o.text)).size === 4, `${where}: cần 4 phương án khác nhau`);
  check('ABCD'.includes(q.correctKey) && q.explanation, `${where}: thiếu correctKey hoặc explanation`);
}

// Ôn tập
const review = JSON.parse(readFileSync(join(root, 'src/data/review.json'), 'utf8'));
checkText('review.json', review);
for (const topic of review.topics) {
  check(topic.points.length > 0 && topic.exercises.length > 0, `review.json > ${topic.id}: thiếu points hoặc exercises`);
  const titles = topic.exercises.map((e) => e.title);
  check(new Set(titles).size === titles.length, `review.json > ${topic.id}: trùng tên bài`);
  for (const e of topic.exercises) {
    check(e.question && e.answer && Number.isInteger(e.time), `review.json > ${topic.id} > ${e.title}: thiếu question, answer hoặc time`);
  }
}

// Lập trình
const codingDir = join(root, 'src/data/coding');
const { groups, problems } = JSON.parse(readFileSync(join(codingDir, 'problems.json'), 'utf8'));
const groupIds = new Set(groups.map((g) => g.id));
const problemIds = new Set();
for (const p of problems) {
  check(!problemIds.has(p.id), `Bài ${p.id}: trùng id`);
  problemIds.add(p.id);
  check(groupIds.has(p.group), `Bài ${p.id}: group không hợp lệ`);
  check(LEVELS.includes(p.level), `Bài ${p.id}: level không hợp lệ`);
  check(p.samples.length > 0, `Bài ${p.id}: chưa có test mẫu`);
  check(existsSync(join(codingDir, 'solutions', `${p.id}.cpp`)), `Bài ${p.id}: thiếu solutions/${p.id}.cpp`);
  checkText(`Bài ${p.id}`, p);
}

// Viva: câu trả lời mẫu phải chứa đủ các ý, nếu không từ khóa đang sai
const viva = JSON.parse(readFileSync(join(root, 'src/data/viva.json'), 'utf8'));
checkText('viva.json', viva);
const vivaIds = new Set();
for (const q of viva.topics.flatMap((t) => t.questions)) {
  check(!vivaIds.has(q.id), `viva.json > ${q.id}: trùng id`);
  vivaIds.add(q.id);
  check(q.choices?.length === 4 && new Set(q.choices).size === 4, `viva.json > ${q.id}: cần 4 lựa chọn khác nhau`);
  check(q.figure, `viva.json > ${q.id}: thiếu hình minh họa`);
  for (const crop of [q.figure, q.data?.figure].filter((f) => f?.sheet)) {
    check(existsSync(join(root, 'src/assets/viva', `${crop.sheet}.webp`)), `viva.json > ${q.id}: thiếu ảnh ${crop.sheet}`);
    const [x, y, w, h] = crop.view;
    const inside = (m) => m[0] < x + w && m[0] + m[2] > x && m[1] < y + h && m[1] + m[3] > y;
    check(crop.marks.every(inside), `viva.json > ${q.id}: khung nằm ngoài vùng cắt`);
  }
  for (const bar of q.data?.bars ?? []) check(bar.value <= bar.limit, `viva.json > ${q.id}: ${bar.label} vượt giới hạn`);
  for (const prompt of q.follow ? [q, q.follow] : [q]) {
    check(prompt.ask && prompt.points.length > 0, `viva.json > ${q.id}: thiếu ask hoặc points`);
    for (const point of prompt.points) {
      check(mentions(prompt.answer, point.keys), `viva.json > ${q.id}: câu trả lời mẫu không khớp ý "${point.text}"`);
    }
  }
}

check(new Set(viva.facts.map((g) => g.id)).size === viva.facts.length && viva.facts.every((g) => /^[a-z0-9-]+$/.test(g.id)), 'viva.json > facts: id trùng hoặc sai dạng');
for (const card of viva.facts.flatMap((group) => group.cards)) {
  const where = `viva.json > số liệu "${card.title}"`;
  check(card.numbers.length > 0 && card.tip, `${where}: thiếu numbers hoặc tip`);
  check(card.figure.sheet || card.figure.sketch, `${where}: thiếu hình`);
  const marks = card.figure.marks ?? [];
  if (card.figure.sheet) {
    check(existsSync(join(root, 'src/assets/viva', `${card.figure.sheet}.webp`)), `${where}: thiếu ảnh`);
    const [x, y, w, h] = card.figure.view;
    const inside = (m) => m[0] < x + w && m[0] + m[2] > x && m[1] < y + h && m[1] + m[3] > y;
    check([...marks, ...(card.figure.covers ?? [])].every(inside), `${where}: khung nằm ngoài vùng cắt`);
  }
  for (const number of card.numbers) {
    check(number.at === undefined || marks[number.at], `${where}: "${number.label}" trỏ tới khung không có`);
    check(!number.limit || Number(number.value.replace(',', '.')) <= number.limit, `${where}: "${number.label}" vượt giới hạn`);
  }
}

const vivaChapters = JSON.parse(readFileSync(join(root, 'src/data/viva-lessons.json'), 'utf8')).chapters;
checkText('viva-lessons.json', vivaChapters);
const sims = new Set(
  [...readFileSync(join(root, 'src/components/viva/sims/index.tsx'), 'utf8').matchAll(/^  (\w+): \w+Sim,/gm)].map((m) => m[1]),
);
const lessonIds = new Set();
for (const lesson of vivaChapters.flatMap((chapter) => chapter.lessons)) {
  const where = `viva-lessons.json > ${lesson.id}`;
  check(!lessonIds.has(lesson.id), `${where}: trùng id`);
  lessonIds.add(lesson.id);
  check(lesson.title && lesson.question && lesson.tryIt && lesson.source, `${where}: thiếu title, question, tryIt hoặc source`);
  check(Boolean(lesson.sim) !== Boolean(lesson.figure), `${where}: cần đúng một trong sim và figure`);
  check(!lesson.sim || sims.has(lesson.sim), `${where}: không có hình "${lesson.sim}"`);
  check(!lesson.figure || lesson.figure.marks.length === lesson.takeaways.length, `${where}: số khung phải bằng số takeaways`);
  check(lesson.calc.length > 0 && lesson.takeaways.length > 0, `${where}: thiếu calc hoặc takeaways`);
  check(lesson.checks.length > 0 && lesson.checks.every((id) => vivaIds.has(id)), `${where}: checks trỏ tới câu không có`);
}

// Các file có danh sách sinh viên không được nằm trong repo
const tracked = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' });
for (const name of tracked.split('\n')) check(!/175919|(^|\/)Quiz_1\.pdf$/.test(name), `File cấm trong repo: ${name}`);

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Dữ liệu hợp lệ: ${deckIds.size} bộ đề, ${questionIds.size - theoryCount} câu hỏi, ${theoryCount} câu quiz lý thuyết, ${problems.length} bài lập trình, ${vivaIds.size} câu và ${lessonIds.size} bài học đồ án.`);
