import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Circle, ChevronDown, Search } from 'lucide-react';
import { FIELD } from '../../../src/components/layout/ui';
import { lessonNumber, lessons, noteOfLesson, stageNumber, stages, TYPE_LABEL } from '../../lib/course';
import { href } from '../../lib/route';
import { countDone, progressStore, useStore } from '../../lib/storage';
import type { Lesson, LessonType } from '../../types';

/** Bỏ dấu để tìm "moc don" cũng ra "Móc đơn" */
const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

const haystack = new Map(lessons.map((lesson) => [lesson, plain(`${lessonNumber(lesson)} ${noteOfLesson(lesson).title} ${lesson.title}`)]));

interface LessonListProps {
  /** Mã bài đang mở */
  current?: string;
  /** Chặng đang mở; mở sẵn nhóm này */
  stageId: string;
}

/** 63 bài theo 8 chặng, có tìm kiếm và hai bộ lọc */
export function LessonList({ current, stageId }: LessonListProps) {
  const progress = useStore(progressStore);
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState('');
  const [type, setType] = useState<LessonType | ''>('');
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set([stageId]));
  const ref = useRef<HTMLDivElement>(null);
  const filtering = Boolean(query.trim() || stage || type);

  useEffect(() => setOpen((prev) => (prev.has(stageId) ? prev : new Set(prev).add(stageId))), [stageId]);
  useEffect(() => {
    // Chỉ cuộn trong cột danh sách, không kéo cả trang
    const box = ref.current;
    const item = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !item) return;
    const top = item.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 60) box.scrollTop = top - box.clientHeight / 3;
  }, [current]);

  const found = useMemo(() => {
    const words = plain(query).split(/\s+/).filter(Boolean);
    return lessons.filter((lesson) => (!stage || lesson.moduleId === stage) && (!type || lesson.lessonType === type) && words.every((word) => haystack.get(lesson)!.includes(word)));
  }, [query, stage, type]);
  const done = countDone(progress);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-3 pb-3">
        <div>
          <p className="flex items-baseline justify-between text-sm">
            <span className="font-semibold">Tiến độ</span>
            <span className="tabular-nums text-slate-600 dark:text-slate-400">
              {done} / {lessons.length} bài
            </span>
          </p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(done / lessons.length) * 100}%` }} />
          </div>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input type="search" aria-label="Tìm bài" placeholder="Tìm bài" value={query} onChange={(event) => setQuery(event.target.value)} className={`${FIELD} w-full pl-9`} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select aria-label="Lọc theo chặng" value={stage} onChange={(event) => setStage(event.target.value)} className={`${FIELD} min-w-0`}>
            <option value="">Mọi chặng</option>
            {stages.map(({ id }) => (
              <option key={id} value={id}>
                Chặng {stageNumber(id)}
              </option>
            ))}
          </select>
          <select aria-label="Lọc theo loại bài" value={type} onChange={(event) => setType(event.target.value as LessonType | '')} className={`${FIELD} min-w-0`}>
            <option value="">Mọi loại bài</option>
            {Object.entries(TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div ref={ref} className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {filtering ? (
          found.length ? (
            <ul>
              {found.map((lesson) => (
                <LessonLink key={lesson.lessonCode} lesson={lesson} current={current} done={Boolean(progress[lesson.lessonCode]?.done)} />
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">Không có bài nào khớp.</p>
          )
        ) : (
          stages.map((item) => {
            const list = lessons.filter((lesson) => lesson.moduleId === item.id);
            const expanded = open.has(item.id);
            return (
              <section key={item.id} className="border-t border-slate-200 first:border-0 dark:border-slate-800">
                <h3>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() =>
                      setOpen((prev) => {
                        const next = new Set(prev);
                        if (!next.delete(item.id)) next.add(item.id);
                        return next;
                      })
                    }
                    className="flex min-h-12 w-full items-center gap-2 rounded-lg py-2 text-left text-sm font-semibold"
                  >
                    <span className="min-w-0 flex-1">
                      {stageNumber(item.id)}. {item.title}
                    </span>
                    <span className="shrink-0 font-normal tabular-nums text-slate-500 dark:text-slate-400">
                      {countDone(progress, list)}/{list.length}
                    </span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                </h3>
                {expanded && (
                  <ul className="pb-2">
                    <li>
                      <a
                        href={href(`chang/${stageNumber(item.id)}`)}
                        className="flex min-h-10 items-center rounded-lg px-2 text-sm font-medium text-indigo-600 hover:bg-slate-100 dark:text-indigo-400 dark:hover:bg-slate-900"
                      >
                        Bài giảng của chặng
                      </a>
                    </li>
                    {list.map((lesson) => (
                      <LessonLink key={lesson.lessonCode} lesson={lesson} current={current} done={Boolean(progress[lesson.lessonCode]?.done)} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}

function LessonLink({ lesson, current, done }: { lesson: Lesson; current?: string; done: boolean }) {
  const active = lesson.lessonCode === current;
  return (
    <li>
      <a
        href={href(`bai/${lesson.lessonCode}`)}
        aria-current={active ? 'page' : undefined}
        className={`flex items-start gap-2.5 rounded-lg px-2 py-2 text-sm transition ${
          active ? 'bg-indigo-50 font-medium text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200' : 'hover:bg-slate-100 dark:hover:bg-slate-900'
        }`}
      >
        {done ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Đã hoàn thành" />
        ) : (
          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" aria-hidden />
        )}
        <span className="min-w-0 flex-1">
          <span className="block">{noteOfLesson(lesson).title}</span>
          <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">
            {lessonNumber(lesson)} · {lesson.duration}
          </span>
        </span>
      </a>
    </li>
  );
}
