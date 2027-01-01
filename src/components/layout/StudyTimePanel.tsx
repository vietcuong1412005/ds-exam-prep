import { useEffect, useState } from 'react';
import type { ActiveCourse } from '../../types/dsa';
import { dayKey, formatDuration, readStudyTime, totalSeconds } from '../../utils/studyTime';

interface StudyTimePanelProps {
  courses: { id: ActiveCourse; label: string }[];
}

/** Thời gian học của từng môn, hôm nay và tổng cộng. */
export function StudyTimePanel({ courses }: StudyTimePanelProps) {
  const [data, setData] = useState(readStudyTime);

  useEffect(() => {
    const timer = window.setInterval(() => setData(readStudyTime()), 5_000);
    return () => window.clearInterval(timer);
  }, []);

  const today = data[dayKey()] ?? {};
  const rows = courses.map(({ id, label }) => ({ id, label, today: today[id] ?? 0, total: totalSeconds(data, id) }));
  // Cộng theo phút đã làm tròn để khớp với các dòng đang hiện
  const sum = (key: 'today' | 'total') => rows.reduce((acc, row) => acc + Math.floor(row[key] / 60) * 60, 0);

  return (
    <table className="w-full tabular-nums">
      <caption className="mb-2 text-left font-bold">Thời gian học</caption>
      <thead>
        <tr className="text-sm text-slate-600 dark:text-slate-400">
          <th scope="col"><span className="sr-only">Môn</span></th>
          <th scope="col" className="pb-1 text-right font-medium">Hôm nay</th>
          <th scope="col" className="pb-1 text-right font-medium">Tổng</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <th scope="row" className="py-1.5 text-left font-medium">{row.label}</th>
            <td className="py-1.5 text-right">{formatDuration(row.today)}</td>
            <td className="py-1.5 text-right">{formatDuration(row.total)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="border-t border-slate-200 font-bold dark:border-slate-700">
          <th scope="row" className="pt-2 text-left">Cộng</th>
          <td className="pt-2 text-right">{formatDuration(sum('today'))}</td>
          <td className="pt-2 text-right">{formatDuration(sum('total'))}</td>
        </tr>
      </tfoot>
    </table>
  );
}
