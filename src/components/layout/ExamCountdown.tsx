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
      className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-slate-200 pb-4 dark:border-slate-800"
    >
      <p className="flex items-center gap-2 text-sm">
        <CalendarClock className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
        <span className="font-semibold">{exam.title}</span>
        <time dateTime={exam.startsAt} className="text-slate-600 dark:text-slate-400">
          {exam.displayTime}
        </time>
      </p>

      {isOver ? (
        <p className="font-semibold text-indigo-600 dark:text-indigo-400">Đã đến giờ thi. Chúc bạn làm bài tốt!</p>
      ) : (
        <p role="timer" className={`flex items-baseline gap-2.5 text-sm ${isLastDay ? 'text-rose-700 dark:text-rose-400' : ''}`}>
          {units.map(({ label, value }) => (
            <span key={label}>
              <strong className="text-lg font-bold tabular-nums">{String(value).padStart(2, '0')}</strong> {label}
            </span>
          ))}
        </p>
      )}
    </section>
  );
}
