import { ChevronRight } from 'lucide-react';
import review from '../../data/review.json';
import type { ReviewExercise } from '../../types/dsa';
import { RichBlocks, RichText } from '../layout/RichText';
import { BUTTON, CARD } from '../layout/ui';

const SUMMARY = 'flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden';
const LINK = 'inline-flex min-h-10 items-center text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300';
const VIDEO_URL = `https://www.youtube.com/watch?v=${review.videoId}`;

function Exercise({ exercise }: { exercise: ReviewExercise }) {
  return (
    <details className="group/ex">
      <summary className={`${SUMMARY} min-h-12 py-2.5`}>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open/ex:rotate-90" />
        <span className="min-w-0 flex-1 group-open/ex:font-medium"><RichText text={exercise.title} /></span>
      </summary>
      <div className="space-y-4 pb-5 pt-1 sm:pl-7">
        <RichBlocks text={exercise.question} textClassName="max-w-prose leading-relaxed" />
        {/* Đáp án đóng sẵn để tự làm trước */}
        <details className="group/answer">
          <summary className={`${BUTTON} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
            <span className="group-open/answer:hidden">Xem đáp án</span>
            <span className="hidden group-open/answer:inline">Ẩn đáp án</span>
          </summary>
          <div className="mt-4 space-y-3 leading-relaxed">
            <RichBlocks text={exercise.answer} textClassName="max-w-prose font-semibold" />
            {exercise.steps && (
              <ol className="max-w-prose list-decimal space-y-1.5 pl-5">
                {exercise.steps.map((step) => (
                  <li key={step} className="break-words"><RichText text={step} /></li>
                ))}
              </ol>
            )}
            {exercise.note && (
              <p className="max-w-prose rounded-xl bg-amber-50 px-4 py-3 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                <strong className="font-semibold">Lưu ý: </strong>
                <RichText text={exercise.note} />
              </p>
            )}
            <a href={`${VIDEO_URL}&t=${exercise.time}s`} target="_blank" rel="noreferrer" className={LINK}>
              Xem đoạn này trong video
            </a>
          </div>
        </details>
      </div>
    </details>
  );
}

/** Mục Ôn tập: ý chính và bài mẫu theo chủ đề, tổng hợp từ buổi chữa đề cuối kỳ (src/data/review.json). */
export function ReviewList() {
  return (
    <div className="space-y-4">
      <div className={`${CARD} divide-y divide-slate-200 overflow-hidden dark:divide-slate-800`}>
        {review.topics.map((topic) => (
          <details key={topic.id} className="group">
            <summary className={`${SUMMARY} min-h-16 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-5`}>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-90" />
              <span className="min-w-0 flex-1 font-medium">{topic.title}</span>
              <span className="shrink-0 text-sm tabular-nums text-slate-600 dark:text-slate-400">
                {topic.exercises.length} bài
              </span>
            </summary>
            <div className="px-4 pb-5 pt-1 sm:px-5 sm:pl-12">
              <ul className="max-w-prose list-disc space-y-2 pl-5 leading-relaxed">
                {topic.points.map((point) => (
                  <li key={point} className="break-words"><RichText text={point} /></li>
                ))}
              </ul>
              <h3 className="mt-6 font-semibold">Bài mẫu</h3>
              <div className="mt-1 divide-y divide-slate-200 dark:divide-slate-800">
                {topic.exercises.map((exercise) => (
                  <Exercise key={exercise.title} exercise={exercise} />
                ))}
              </div>
            </div>
          </details>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-6">
        <a href={VIDEO_URL} target="_blank" rel="noreferrer" title={review.videoTitle} className={LINK}>Video gốc</a>
        <a href={review.notesUrl} target="_blank" rel="noreferrer" className={LINK}>Bản viết tay của tác giả</a>
      </div>
    </div>
  );
}
