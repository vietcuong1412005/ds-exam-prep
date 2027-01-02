import { useEffect, useRef } from 'react';
import { ArrowRight, Check, ListChecks } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../../../src/components/layout/ui';
import { lessonNumber, lessonPath, lessons, lessonsOf, stageNumber, stages } from '../../lib/course';
import { href } from '../../lib/route';
import { countDone, lastLessonStore, nextLesson, progressStore, taskStore, useStore } from '../../lib/storage';
import { Thumb } from './Thumb';

/** Trang đầu: học tiếp bài nào, và cả sáu chặng */
export function Home() {
  const progress = useStore(progressStore);
  const tasks = useStore(taskStore);
  const next = nextLesson(progress, useStore(lastLessonStore));
  const started = next && (progress[next.id]?.steps.length ?? 0) > 0;
  // Vào thẳng bước đầu tiên còn dở
  const resume = next ? Math.max(0, next.steps.findIndex((_, i) => !progress[next.id]?.steps.includes(i))) : 0;
  const card = useRef<HTMLAnchorElement>(null);
  const done = countDone(progress);

  // Học được vài chặng rồi thì mở trang là thấy ngay bài đang học
  useEffect(() => {
    if (next && lessonNumber(next) > 8 && window.scrollY === 0) card.current?.scrollIntoView({ block: 'center' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold">Tự học Guitar nâng cao</h1>
      <p className="mt-1 text-slate-600 dark:text-slate-400">
        Xong {done}/{lessons.length} bài
      </p>
      {next ? (
        <section className={`${CARD} mt-4 flex items-center gap-4 p-4 sm:gap-6 sm:p-5`}>
          <div className="w-28 shrink-0 rounded-xl bg-slate-100 p-1 sm:w-44 dark:bg-slate-800">
            <Thumb lesson={next} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
              {started ? 'Học tiếp' : done ? 'Bài tiếp theo' : 'Bắt đầu'}: Bài {lessonNumber(next)}
            </p>
            <h2 className="mt-0.5 text-xl font-bold sm:text-2xl">{next.title}</h2>
            <p className="mt-1 hidden text-slate-600 sm:block dark:text-slate-400">{next.goal}</p>
            <a href={href(lessonPath(next, resume + 1))} className={`${BUTTON_PRIMARY} mt-3`}>
              {started ? 'Học tiếp' : 'Vào học'}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          </div>
        </section>
      ) : (
        <p className={`${CARD} mt-4 p-5 text-lg font-semibold`}>Bạn đã học xong cả {lessons.length} bài. Giờ là lúc tập với đàn theo checklist từng chặng.</p>
      )}

      {stages.map((stage) => {
        const list = lessonsOf(stage.id);
        const practiced = stage.tasks.filter(({ id }) => tasks[id]?.done).length;
        return (
          <section key={stage.id} className="mt-9">
            <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="min-w-0 flex-1 basis-64">
                <h2 className="text-lg font-bold">
                  Chặng {stageNumber(stage.id)}: {stage.title}
                </h2>
                <p className="text-slate-600 dark:text-slate-400">{stage.lead}</p>
              </div>
              <a href={href(`chang/${stageNumber(stage.id)}`)} className={BUTTON}>
                <ListChecks className="h-4 w-4" aria-hidden />
                Tập với đàn
                <span className="tabular-nums text-slate-600 dark:text-slate-400">
                  {practiced}/{stage.tasks.length}
                </span>
              </a>
            </div>
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {list.map((lesson) => {
                const state = progress[lesson.id];
                const current = lesson === next;
                const part = state?.done ? 1 : (state?.steps.length ?? 0) / lesson.steps.length;
                return (
                  <li key={lesson.id}>
                    <a
                      ref={current ? card : undefined}
                      href={href(lessonPath(lesson))}
                      aria-current={current ? 'step' : undefined}
                      className={`flex h-full flex-col overflow-hidden rounded-2xl border-2 bg-white transition hover:border-indigo-400 dark:bg-slate-900 dark:hover:border-indigo-400 ${
                        current ? 'border-indigo-600 dark:border-indigo-400' : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <span className="relative block aspect-[5/3] bg-slate-100 dark:bg-slate-800/70">
                        <Thumb lesson={lesson} />
                        {state?.done && (
                          <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
                            <Check className="h-4 w-4" aria-label="Đã xong" />
                          </span>
                        )}
                      </span>
                      <span className="h-1 bg-slate-200 dark:bg-slate-800">
                        <span className={`block h-full ${state?.done ? 'bg-emerald-600' : 'bg-indigo-600 dark:bg-indigo-400'}`} style={{ width: `${part * 100}%` }} />
                      </span>
                      <span className="flex-1 px-3 py-2.5">
                        <span className="block text-sm text-slate-600 dark:text-slate-400">Bài {lessonNumber(lesson)}</span>
                        <span className="block leading-snug font-semibold">{lesson.title}</span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
