import { useState } from 'react';
import { LIFT, powerFlow, STAGES } from '../../../utils/liftMath';
import { Slider, Verdict, vi } from './parts';

const MAX = 1.4;

/** Công suất hao dần từ động cơ ra thanh răng; đổi khối lượng hàng để xem động cơ còn đủ không */
export function PowerSim() {
  const [load, setLoad] = useState(LIFT.loadKg);
  const flow = powerFlow(load);
  const need = flow[0];
  const ok = need <= LIFT.motorKw;
  const names = ['Động cơ', ...STAGES.map((s) => s.name)];

  return (
    <>
      <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
        <ul className="space-y-3">
          {flow.map((power, i) => (
            <li key={names[i]}>
              <p className="flex justify-between gap-3">
                <span>{names[i]}</span>
                <span className="font-semibold tabular-nums">{vi(power, 3)} kW</span>
              </p>
              <div className="relative mt-1 h-3">
                <div
                  className={`h-full rounded-r ${i === 0 && !ok ? 'bg-orange-600 dark:bg-orange-400' : 'bg-indigo-600 dark:bg-indigo-400'}`}
                  style={{ width: `${(power / MAX) * 100}%` }}
                />
                {i === 0 && (
                  <span
                    className="absolute -inset-y-1 w-0.5 bg-slate-900 dark:bg-white"
                    style={{ left: `${(LIFT.motorKw / MAX) * 100}%` }}
                  />
                )}
              </div>
              {i === 0 && (
                <p
                  className="mt-1.5 w-max -translate-x-1/2 text-sm text-slate-600 dark:text-slate-400"
                  style={{ marginLeft: `${(LIFT.motorKw / MAX) * 100}%` }}
                >
                  có 1,1 kW
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
      <Slider label="Khối lượng hàng" value={load} text={`${vi(load)} kg`} min={0} max={700} step={20} onChange={setLoad} />
      <Verdict ok={ok}>
        {ok
          ? `Động cơ 1,1 kW đủ dùng, còn dư ${vi((LIFT.motorKw / need - 1) * 100)}% so với mức cần.`
          : `Cần ${vi(need, 2)} kW, động cơ 1,1 kW bị quá tải. Phải chọn loại lớn hơn.`}
      </Verdict>
    </>
  );
}
