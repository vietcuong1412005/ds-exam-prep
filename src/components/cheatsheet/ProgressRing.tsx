import { CheckCircle2 } from 'lucide-react';

interface ProgressRingProps {
  done: number;
  total: number;
  mastered: boolean;
  /** Lời đọc cho trình đọc màn hình, mặc định nói về quiz */
  label?: string;
}

const RADIUS = 8;
const LENGTH = 2 * Math.PI * RADIUS;

/** Vòng tròn đầy dần theo số câu quiz làm đúng; thành dấu tích khi đã đánh dấu thuộc. */
export function ProgressRing({ done, total, mastered, label }: ProgressRingProps) {
  if (mastered) {
    return <CheckCircle2 aria-label={label ?? 'Đã thuộc'} className="h-5.5 w-5.5 shrink-0 text-emerald-600 dark:text-emerald-400" />;
  }
  return (
    <svg
      viewBox="0 0 22 22"
      role="img"
      aria-label={label ?? `Quiz đúng ${done}/${total}`}
      className="h-5.5 w-5.5 shrink-0 -rotate-90 fill-none"
      strokeWidth="2.5"
    >
      <circle cx="11" cy="11" r={RADIUS} className="stroke-slate-300 dark:stroke-slate-700" />
      {done > 0 && (
        <circle
          cx="11"
          cy="11"
          r={RADIUS}
          strokeDasharray={`${(done / total) * LENGTH} ${LENGTH}`}
          className="stroke-emerald-600 dark:stroke-emerald-400"
        />
      )}
    </svg>
  );
}
