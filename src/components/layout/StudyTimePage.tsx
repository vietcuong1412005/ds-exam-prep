import { useEffect, useState } from 'react';
import type { ActiveCourse } from '../../types/dsa';
import { HubPageLayout } from './HubPageLayout';
import { dayKey, formatDuration, readStudyTime, totalSeconds } from '../../utils/studyTime';

const COURSES: { id: ActiveCourse; label: string }[] = [
  { id: 'dsa', label: 'DSA' },
  { id: 'ml', label: 'ML' },
  { id: 'ielts', label: 'IELTS' },
  { id: 'viva', label: 'Q&A' },
];

/** Thời gian học của từng môn, hôm nay và tổng cộng. */
export function StudyTimePage({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState(readStudyTime);

  useEffect(() => {
    const timer = window.setInterval(() => setData(readStudyTime()), 5_000);
    return () => window.clearInterval(timer);
  }, []);

  const today = data[dayKey()] ?? {};
  const rows = COURSES.map(({ id, label }) => ({ id, label, today: today[id] ?? 0, total: totalSeconds(data, id) }));
  // Cộng theo phút đã làm tròn để khớp với các dòng đang hiện
  const sum = (key: 'today' | 'total') => rows.reduce((acc, row) => acc + Math.floor(row[key] / 60) * 60, 0);

  return (
    <HubPageLayout title="Thời gian học" onBack={onBack}>
      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full tabular-nums" aria-label="Thời gian học">
          <thead>
            <tr className="text-slate-600 dark:text-slate-400">
              <th scope="col"><span className="sr-only">Môn</span></th>
              <th scope="col" className="py-3 text-right font-medium">Hôm nay</th>
              <th scope="col" className="py-3 text-right font-medium">Tổng</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-slate-200 dark:border-slate-800">
                <th scope="row" className="py-4 text-left font-medium">{row.label}</th>
                <td className="py-4 text-right">{formatDuration(row.today)}</td>
                <td className="py-4 text-right">{formatDuration(row.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 font-bold dark:border-slate-800">
              <th scope="row" className="py-4 text-left">Cộng</th>
              <td className="py-4 text-right">{formatDuration(sum('today'))}</td>
              <td className="py-4 text-right">{formatDuration(sum('total'))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </HubPageLayout>
  );
}
