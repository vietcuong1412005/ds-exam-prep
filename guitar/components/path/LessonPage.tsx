import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, ListChecks, X } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../../../src/components/layout/ui';
import { findQuestion, findVideo, lessonNumber, lessonPath, lessons, stageNumber } from '../../lib/course';
import { href, navigate } from '../../lib/route';
import { completeLesson, finishStep, lastLessonStore, progressStore, useStore } from '../../lib/storage';
import type { PathLesson, Step } from '../../types';
import { QuestionCard } from '../quiz/QuestionCard';
import { Sim, type SimKind } from '../sims';
import { VideoPlayer } from './VideoPlayer';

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
  return (
    <section className="pt-5 pb-10 sm:pt-7">
      <div className={`mx-auto mb-5 ${step.quiz ? 'max-w-3xl' : 'max-w-4xl'}`}>
        <h1 className="text-xl font-bold sm:text-2xl">{step.title}</h1>
        {step.text && <p className="mt-1 text-slate-700 sm:text-lg dark:text-slate-300">{step.text}</p>}
      </div>
      {step.sim && (
        <div className={`${CARD} mx-auto max-w-4xl p-4 sm:p-6`}>
          <Sim kind={step.sim as SimKind} config={step.config} onDone={onDone} />
        </div>
      )}
      {step.quiz && <QuickCheck ids={step.quiz} onDone={onDone} />}
    </section>
  );
}

function QuickCheck({ ids, onDone }: { ids: string[]; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const question = findQuestion(ids[index]);
  useEffect(() => {
    if (picks.length === ids.length) onDone();
  }, [picks, ids, onDone]);
  return (
    <div className={`${CARD} mx-auto max-w-3xl p-5 sm:p-6`}>
      {ids.length > 1 && (
        <p className="mb-3 text-sm text-slate-600 tabular-nums dark:text-slate-400">
          Câu {index + 1}/{ids.length}
        </p>
      )}
      <QuestionCard key={question.id} question={question} picked={picks[index]} onPick={(option) => setPicks([...picks, option])} next={index + 1 < ids.length ? { label: 'Câu tiếp', onClick: () => setIndex(index + 1) } : undefined} />
    </div>
  );
}

function Recap({ lesson }: { lesson: PathLesson }) {
  const progress = useStore(progressStore)[lesson.id];
  const next = lessons[lessons.indexOf(lesson) + 1];
  const left = lesson.steps.flatMap((step, i) => (progress?.steps.includes(i) ? [] : [{ step, i }]));
  const video = findVideo(lesson.video);
  const complete = left.length === 0;
  const stage = stageNumber(lesson.stage);
  const lastOfStage = next?.stage !== lesson.stage;

  useEffect(() => {
    if (complete) completeLesson(lesson.id);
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
          {next && (
            <a href={href(lessonPath(next))} className={complete || progress?.done ? BUTTON_PRIMARY : BUTTON}>
              Bài {lessonNumber(next)}: {next.title}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          )}
          {lastOfStage && (
            <a href={href(`chang/${stage}`)} className={next ? BUTTON : BUTTON_PRIMARY}>
              <ListChecks className="h-4 w-4" aria-hidden />
              Tập chặng {stage} với đàn
            </a>
          )}
          {!progress?.done && (
            <button type="button" className={BUTTON} onClick={() => completeLesson(lesson.id)}>
              Vẫn tính là xong
            </button>
          )}
        </div>
      </section>

      {video && (
        <section className={`${CARD} p-4 sm:p-5`}>
          <h2 className="mb-3 text-lg font-semibold">Xem thêm</h2>
          <VideoPlayer videos={[video]} />
        </section>
      )}
    </div>
  );
}
