import { ArrowRight, Check } from 'lucide-react';
import { BUTTON_PRIMARY, CARD } from '../../../src/components/layout/ui';
import { findLesson, lessonNumber, lessons, lessonsOf, noteOfLesson, stageNumber, stages } from '../../lib/course';
import { href } from '../../lib/route';
import { countDone, lastLessonStore, progressStore, useStore } from '../../lib/storage';

/** Trang đầu: học tiếp bài nào và tiến độ từng chặng */
export function Overview() {
  const progress = useStore(progressStore);
  const last = findLesson(useStore(lastLessonStore));
  // Bài mở gần nhất đã xong thì gợi ý bài chưa xong kế tiếp
  const next = last && !progress[last.lessonCode]?.done ? last : (lessons.slice(last?.order ?? 0).find((lesson) => !progress[lesson.lessonCode]?.done) ?? lessons.find((lesson) => !progress[lesson.lessonCode]?.done));

  return (
    <div>
      <h1 className="text-2xl font-bold">Tự học Piano</h1>
      <p className="mt-2 max-w-2xl text-slate-600 dark:text-slate-400">
        63 bài video của Hùng Music, chia thành 8 chặng. Mỗi chặng có bài giảng nhạc lý, bài luyện ngón theo Beyer và Czerny, và câu hỏi ôn.
      </p>

      {next ? (
        <section className={`${CARD} mt-6 flex flex-wrap items-center justify-between gap-4 p-5`}>
          <div className="min-w-0">
            <p className="text-sm text-slate-500 dark:text-slate-400">{last ? 'Học tiếp' : 'Bắt đầu từ đây'}</p>
            <p className="mt-1 text-lg font-semibold">
              {lessonNumber(next)}: {noteOfLesson(next).title}
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{noteOfLesson(next).goal}</p>
          </div>
          <a href={href(`bai/${next.lessonCode}`)} className={BUTTON_PRIMARY}>
            Mở bài
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </section>
      ) : (
        <p className={`${CARD} mt-6 p-5 font-medium`}>Bạn đã hoàn thành cả 63 bài.</p>
      )}

      <ol className="mt-6 space-y-3">
        {stages.map((stage) => {
          const list = lessonsOf(stage.id);
          const done = countDone(progress, list);
          return (
            <li key={stage.id}>
              <a href={href(`chang/${stageNumber(stage.id)}`)} className={`${CARD} flex items-center gap-4 p-4 transition hover:border-indigo-300 dark:hover:border-indigo-500/60`}>
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold ${
                    done === list.length ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {done === list.length ? <Check className="h-5 w-5" aria-label="Đã xong" /> : stageNumber(stage.id)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{stage.title}</span>
                  <span className="mt-0.5 block text-sm text-slate-600 dark:text-slate-400">{stage.lead}</span>
                </span>
                <span className="shrink-0 text-sm tabular-nums text-slate-500 dark:text-slate-400">
                  {done}/{list.length}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
