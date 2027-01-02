import cheatsheet from '../data/cheatsheet.json';
import viva from '../data/viva.json';
import vivaLessons from '../data/viva-lessons.json';
import { baseQuiz, CHAPTERS, codingProblems } from './practiceData';

const FIXED: Record<string, string> = {
  'thoi-gian-hoc': 'Thời gian học',
  'cai-dat': 'Cài đặt',
  dsa: 'Lý thuyết · DSA',
  'dsa/ly-thuyet': 'Lý thuyết · DSA',
  'dsa/ly-thuyet/overview': 'Bảng so sánh Big-O · DSA',
  'dsa/luyen-de': 'Luyện đề · DSA',
  'dsa/luyen-de/theo-de': 'Luyện đề · DSA',
  'dsa/luyen-de/on-tap': 'Ôn tập · DSA',
  'dsa/luyen-de/chuong/other': 'Ngoài sáu chương · DSA',
  'dsa/luyen-de/cau-sai': 'Câu làm sai · DSA',
  'dsa/luyen-de/lap-trinh': 'Lập trình · DSA',
  'dsa/luyen-de/thi-thu': 'Thi thử · DSA',
  'dsa/luyen-de/can-hoc': 'Cần học · DSA',
  'dsa/mo-phong': 'Mô phỏng cây BST · DSA',
  'dsa/mo-phong/do-thi': 'Mô phỏng đồ thị · DSA',
  ml: 'ML Research',
  'q-a': 'Q&A đồ án',
  'q-a/bao-ve-thu': 'Bảo vệ thử · Q&A',
  'q-a/cau-yeu': 'Câu còn yếu · Q&A',
};

const named = new Map<string, string>([
  ...[...cheatsheet.dataStructures, ...cheatsheet.sortingAlgorithms].map((t) => [`dsa/ly-thuyet/${t.id}`, `${t.name} · DSA`] as const),
  ...cheatsheet.quickFormulas.map((f) => [`dsa/ly-thuyet/${f.id}`, `${f.title} · DSA`] as const),
  ...CHAPTERS.map((c) => [`dsa/luyen-de/chuong/${c.id}`, `Ch.${c.id} ${c.label} · DSA`] as const),
  ...baseQuiz.decks.map((d) => [`dsa/luyen-de/de/${d.id}`, `${d.title} · DSA`] as const),
  ...codingProblems.map((p) => [`dsa/luyen-de/lap-trinh/${p.id}`, `${p.title} · DSA`] as const),
  ...viva.topics.map((t) => [`q-a/trac-nghiem/${t.id}`, `${t.title} · Q&A`] as const),
  ...viva.facts.map((g) => [`q-a/so-lieu/${g.id}`, `${g.title} · Q&A`] as const),
  ...vivaLessons.chapters.flatMap((c) => c.lessons).map((l) => [`q-a/bai/${l.id}`, `${l.title} · Q&A`] as const),
]);

/** Địa chỉ trỏ tới một bài cụ thể thì trả về bài đó, bỏ phần đang mở bên trong bài; danh sách thì null */
export function routeLesson(path: string) {
  for (const length of [4, 3]) {
    const key = path.split('/').slice(0, length).join('/');
    const title = named.get(key);
    if (title) return { path: key, title: title.replace(/ · [^·]+$/, '') };
  }
  return null;
}

/** Tên hiện trên tab trình duyệt của từng mục */
export function routeTitle(path: string) {
  const [course, skill] = path.split('/');
  if (course === 'ielts') {
    const name = skill || 'listening';
    return `${name[0].toUpperCase()}${name.slice(1)} · IELTS`;
  }
  // Ba phần trong một bài (hình, tính, tự kiểm tra) dùng chung tên bài
  return FIXED[path] ?? named.get(path) ?? named.get(path.split('/').slice(0, 3).join('/')) ?? 'Study Hub';
}
