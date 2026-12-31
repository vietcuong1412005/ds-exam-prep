import { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import exam from '../../data/exam.json';

const EXAM_TIME = new Date(exam.startsAt).getTime();
const DAY_SECONDS = 86_400;

function getSecondsLeft() {
  return Math.max(0, Math.ceil((EXAM_TIME - Date.now()) / 1000));
}

export function ExamCountdown() {
  const [secondsLeft, setSecondsLeft] = useState(getSecondsLeft);
  const isOver = secondsLeft === 0;

  useEffect(() => {
    if (isOver) return;
    // Luôn tính lại từ đồng hồ máy nên không bị trôi khi tab chạy nền
    const timer = window.setInterval(() => setSecondsLeft(getSecondsLeft()), 1000);
    return () => window.clearInterval(timer);
  }, [isOver]);

  const isLastDay = secondsLeft <= DAY_SECONDS;
  const units = [
    { label: 'ngày', value: Math.floor(secondsLeft / DAY_SECONDS) },
    { label: 'giờ', value: Math.floor((secondsLeft % DAY_SECONDS) / 3600) },
    { label: 'phút', value: Math.floor((secondsLeft % 3600) / 60) },
    { label: 'giây', value: secondsLeft % 60 },
  ];

  return (
    <section
      aria-label={`Đếm ngược đến ${exam.title}`}
      className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <div className="flex items-center gap-3">
        <CalendarClock className="h-6 w-6 shrink-0 text-indigo-600 dark:text-indigo-400" />
        <div>
          <h2 className="font-semibold">{exam.title}</h2>
          <time dateTime={exam.startsAt} className="text-sm text-slate-600 dark:text-slate-400">
            {exam.displayTime}
          </time>
        </div>
      </div>

      {isOver ? (
        <p className="font-semibold text-indigo-600 dark:text-indigo-400">Đã đến giờ thi. Chúc bạn làm bài tốt!</p>
      ) : (
        <div role="timer" className="grid grid-cols-4 gap-2">
          {units.map(({ label, value }) => (
            <div
              key={label}
              className={`rounded-xl px-2 py-1.5 text-center sm:min-w-16 ${
                isLastDay
                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                  : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
              }`}
            >
              <div className="text-2xl font-bold leading-tight tabular-nums">{String(value).padStart(2, '0')}</div>
              <div className="text-xs">{label}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
