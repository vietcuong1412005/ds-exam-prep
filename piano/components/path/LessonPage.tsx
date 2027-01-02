import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY, CARD, FIELD } from '../../../src/components/layout/ui';
import { findDrill, findRhythm, lessonNumber, lessonPath, lessons, questions, videos } from '../../lib/course';
import { href, navigate } from '../../lib/route';
import { drillStore, finishStep, lastLessonStore, progressStore, updateProgress, useStore } from '../../lib/storage';
import type { PathLesson, Step } from '../../types';
import { LinkList } from '../course/LinkList';
import { DrillPlayer } from '../practice/DrillPlayer';
import { RhythmTrainer } from '../practice/RhythmTrainer';
import { QuestionCard } from '../quiz/QuestionCard';
import { Sim, type SimKind } from '../sims';
import { VideoCard } from './VideoCard';

/** Một bài học: mỗi màn hình một việc, làm xong thì sang bước sau. Bước cuối là phần chốt lại. */
export function LessonPage({ lesson, step }: { lesson: PathLesson; step: number }) {
  const total = lesson.steps.length;
  const at = Math.min(Math.max(1, step || 1), total + 1);
  const finished = useStore(progressStore)[lesson.id]?.steps ?? [];
  const current = lesson.steps[at - 1];
  const ready = finished.includes(at - 1);

  useEffect(() => lastLessonStore.set(lesson.id), [lesson.id]);
  const onDone = useCallback(() => finishStep(lesson.id, at - 1), [lesson.id, at]);

  return (
    <div>
      <div className="sticky top-0 z-30 -mx-4 flex items-center gap-3 border-b border-slate-200 bg-slate-50/95 px-4 py-2 backdrop-blur-md sm:-mx-6 sm:gap-4 sm:px-6 dark:border-slate-800 dark:bg-slate-950/95">
        <a href={href('')} aria-label="Về lộ trình" title="Về lộ trình" className="-ml-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800">
          <X className="h-5 w-5" aria-hidden />
        </a>
        <p className="hidden shrink-0 font-semibold sm:block">
          Bài {lessonNumber(lesson)}: {lesson.title}
        </p>
        <nav aria-label="Các bước của bài" className="flex min-w-0 flex-1 gap-1">
          {[...lesson.steps, { title: 'Chốt lại' }].map(({ title }, i) => (
            <a key={i} href={href(lessonPath(lesson, i + 1))} aria-current={i + 1 === at ? 'step' : undefined} aria-label={`Bước ${i + 1}: ${title}${finished.includes(i) ? ', đã xong' : ''}`} title={title} className="group flex h-10 flex-1 items-center">
              <span className={`w-full rounded-full transition-all ${i + 1 === at ? 'h-3' : 'h-2 group-hover:h-3'} ${finished.includes(i) ? 'bg-emerald-600' : i + 1 === at ? 'bg-indigo-600 dark:bg-indigo-400' : 'bg-slate-300 dark:bg-slate-700'}`} />
            </a>
          ))}
        </nav>
        {current && (
          <button type="button" onClick={() => navigate(lessonPath(lesson, at + 1))} className={`${ready ? BUTTON_PRIMARY : BUTTON} shrink-0`}>
            {ready ? 'Tiếp' : 'Bỏ qua'}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>

      {current ? <StepView key={`${lesson.id}${at}`} step={current} onDone={onDone} /> : <Recap lesson={lesson} />}
    </div>
  );
}

function StepView({ step, onDone }: { step: Step; onDone: () => void }) {
  const drill = findDrill(step.drill);
  const rhythm = findRhythm(step.rhythm);
  return (
    <section className={drill ? 'pt-4' : 'pt-5 pb-10 sm:pt-7'}>
      <div className={`mx-auto ${drill ? 'mb-4' : `mb-5 ${step.quiz ? 'max-w-3xl' : 'max-w-4xl'}`}`}>
        <h1 className="text-xl font-bold sm:text-2xl">{step.title}</h1>
        {step.text && <p className="mt-1 text-slate-700 sm:text-lg dark:text-slate-300">{step.text}</p>}
      </div>
      {step.sim && (
        <div className={`${CARD} mx-auto max-w-4xl p-4 sm:p-6`}>
          <Sim kind={step.sim as SimKind} config={step.config} onDone={onDone} />
        </div>
      )}
      {drill && <DrillPlayer drill={drill} onFinish={onDone} />}
      {rhythm && (
        <div className="mx-auto max-w-4xl">
          <RhythmTrainer pattern={rhythm} onFinish={onDone} />
        </div>
      )}
      {step.quiz && <QuickCheck ids={step.quiz} onDone={onDone} />}
    </section>
  );
}

function QuickCheck({ ids, onDone }: { ids: string[]; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const list = ids.map((id) => questions.find((question) => question.id === id)!);
  const question = list[index];
  useEffect(() => {
    if (picks.length === ids.length) onDone();
  }, [picks, ids, onDone]);
  return (
    <div className={`${CARD} mx-auto max-w-3xl p-5 sm:p-6`}>
      {list.length > 1 && (
        <p className="mb-3 text-sm text-slate-600 tabular-nums dark:text-slate-400">
          Câu {index + 1}/{list.length}
        </p>
      )}
      <QuestionCard key={question.id} question={question} picked={picks[index]} onPick={(option) => setPicks([...picks, option])} next={index + 1 < list.length ? { label: 'Câu tiếp', onClick: () => setIndex(index + 1) } : undefined} />
    </div>
  );
}

function Recap({ lesson }: { lesson: PathLesson }) {
  const progress = useStore(progressStore)[lesson.id];
  const records = useStore(drillStore);
  const next = lessons[lessons.indexOf(lesson) + 1];
  const left = lesson.steps.flatMap((step, i) => (progress?.steps.includes(i) ? [] : [{ step, i }]));
  const video = videos.filter((item) => item.lesson === lesson.id && item.use !== 'skip');
  const drills = [...new Set([...lesson.steps.flatMap((step) => step.drill ?? []), ...(lesson.more ?? [])])].map((id) => findDrill(id)!);
  const complete = left.length === 0;

  useEffect(() => {
    if (complete) updateProgress(lesson.id, { done: true });
  }, [complete, lesson.id]);

  return (
    <div className="mx-auto max-w-3xl space-y-5 pt-6 pb-10">
      <section className={`${CARD} p-5 sm:p-6`}>
        <h1 className="flex items-center gap-3 text-xl font-bold sm:text-2xl">
          {progress?.done && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Check className="h-5 w-5" aria-hidden />
            </span>
          )}
          {progress?.done ? `Xong Bài ${lessonNumber(lesson)}` : 'Chốt lại'}
        </h1>
        <ul className="mt-4 space-y-2 text-lg">
          {lesson.recap.map((line) => (
            <li key={line} className="flex gap-3">
              <span aria-hidden className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              {line}
            </li>
          ))}
        </ul>
        {!complete && !progress?.done && (
          <div className="mt-5 rounded-xl bg-amber-50 px-4 py-3 dark:bg-amber-500/10">
            <p className="font-medium">Còn {left.length} bước chưa làm:</p>
            <ul className="mt-1">
              {left.map(({ step, i }) => (
                <li key={i}>
                  <a href={href(lessonPath(lesson, i + 1))} className="inline-flex min-h-9 items-center font-medium text-indigo-700 hover:underline dark:text-indigo-300">
                    Bước {i + 1}: {step.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {next ? (
            <a href={href(lessonPath(next))} className={complete || progress?.done ? BUTTON_PRIMARY : BUTTON}>
              Bài {lessonNumber(next)}: {next.title}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          ) : (
            <a href={href('video')} className={BUTTON_PRIMARY}>
              Chọn bài tiếp theo để tập
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          )}
          {!progress?.done && (
            <button type="button" className={BUTTON} onClick={() => updateProgress(lesson.id, { done: true })}>
              Vẫn tính là xong
            </button>
          )}
        </div>
      </section>

      {video.length > 0 && (
        <section className={`${CARD} divide-y divide-slate-100 px-5 dark:divide-slate-800`}>
          <h2 className="py-4 text-lg font-semibold">{video[0].use === 'watch' ? 'Video nên xem' : 'Muốn tập thêm bài mới'}</h2>
          {video.map((item) => (
            <div key={item.code} className="py-4">
              <VideoCard video={item.why ? item : { ...item, why: 'Bài còn bản quyền nên chỉ có video, không có bản nhạc trên trang.' }} />
            </div>
          ))}
        </section>
      )}

      {drills.length > 0 && (
        <section className={`${CARD} px-5 pt-4 pb-1`}>
          <h2 className="text-lg font-semibold">Tập thêm cho nhanh và sạch</h2>
          <LinkList
            items={drills.map((drill) => {
              const record = records[drill.id];
              return { to: `luyen-ngon/${drill.id}`, title: drill.title, detail: record?.bpm ? `Sạch ở ${record.bpm} BPM, mục tiêu ${drill.bpm}` : `Mục tiêu ${drill.bpm} BPM`, done: (record?.bpm ?? 0) >= drill.bpm };
            })}
          />
        </section>
      )}

      <section className={`${CARD} p-5`}>
        <label htmlFor="lesson-note" className="text-lg font-semibold">
          Chỗ hay vấp
        </label>
        <textarea
          id="lesson-note"
          rows={3}
          value={progress?.note ?? ''}
          onChange={(event) => updateProgress(lesson.id, { note: event.target.value })}
          placeholder="Ngón 4 hay bị yếu, tập chậm lại"
          className={`${FIELD} mt-2 w-full resize-y`}
        />
      </section>
    </div>
  );
}
