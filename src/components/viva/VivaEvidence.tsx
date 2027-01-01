import type { VivaEvidence as Evidence } from '../../types/viva';
import { VivaFigure } from './VivaFigure';
import { VivaSketch } from './VivaSketch';

const vi = (n: number) => String(n).replace('.', ',');

/** Hình và số liệu trong thuyết minh, hiện sau khi trả lời. */
export function VivaEvidence({ data }: { data: Evidence }) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Số liệu</h3>
      {data.figure && <VivaFigure crop={data.figure} />}
      {data.sketch && <VivaSketch sketch={data.sketch} />}
      {data.bars && (
        <ul className="space-y-3">
          {data.bars.map(({ label, value, limit, unit }) => (
            <li key={label}>
              <div className="mb-1 flex flex-wrap justify-between gap-x-4">
                <span>{label}</span>
                <span className="font-medium tabular-nums">
                  {vi(value)} / {vi(limit)} {unit}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden>
                <div
                  className={`h-full rounded-full ${value / limit > 0.95 ? 'bg-orange-600 dark:bg-orange-400' : 'bg-indigo-600 dark:bg-indigo-400'}`}
                  style={{ width: `${(value / limit) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      {data.rows && (
        <dl className="divide-y divide-slate-200 dark:divide-slate-800">
          {data.rows.map(([label, value]) => (
            <div key={label + value} className="grid grid-cols-[2fr_3fr] gap-3 py-2">
              <dt className="text-slate-600 dark:text-slate-400">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
