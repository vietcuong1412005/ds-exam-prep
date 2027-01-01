import { useId, useState } from 'react';
import { OIL } from '../../../utils/liftMath';
import { INK, LINE, METAL, Readings, Slider, Stage, Verdict, vi } from './parts';

const S = 0.45;
const FLOOR = 244;
const y = (mm: number) => FLOOR - mm * S;

/** Kéo mức dầu, xem bánh 4 và bánh 2 chạm dầu lúc nào */
export function OilSim() {
  const clip = useId();
  const [level, setLevel] = useState(70);
  const deep = Math.max(0, level - OIL.gear4Low);
  const tooMuch = deep > OIL.gear4Radius / 3;
  const state = deep < OIL.toothHeight ? 'low' : level > OIL.max ? 'high' : level < OIL.min ? 'under' : 'ok';
  const touches2 = level >= OIL.gear2Low;
  const r4 = OIL.gear4Radius * S;
  const r2 = 136.5 * S;
  const centre = y(OIL.gear4Low + OIL.gear4Radius);

  return (
    <>
      <Stage viewBox="0 0 360 262" label={`Mức dầu cách đáy ${level} mm, bánh 4 ngập ${deep} mm`}>
        <clipPath id={clip}>
          <rect x={26} y={0} width={318} height={FLOOR} />
        </clipPath>
        <path d={`M20 20V${FLOOR + 6}H350V20`} fill="none" className={LINE} strokeWidth={9} />
        <g clipPath={`url(#${clip})`}>
          <circle cx={132} cy={centre} r={r4} className={METAL} strokeWidth={2} />
          <circle cx={132 + 240 * S} cy={centre} r={r2} className={METAL} strokeWidth={2} />
          <circle cx={132 + 390 * S} cy={centre} r={8} className={METAL} strokeWidth={2} />
          <rect x={25} y={y(level)} width={320} height={FLOOR + 2 - y(level)} className="fill-amber-500/45" />
          <path d={`M25 ${y(level)}H345`} className="stroke-amber-700 dark:stroke-amber-400" strokeWidth={2.5} />
        </g>
        {[
          { label: 'MAX', at: OIL.max },
          { label: 'MIN', at: OIL.min },
        ].map((mark) => (
          <g key={mark.label}>
            <path d={`M312 ${y(mark.at)}H345`} className="stroke-slate-900 dark:stroke-white" strokeWidth={2} />
            <text x={308} y={y(mark.at) + 4} textAnchor="end" fontSize={12} fontWeight={700} className={INK}>{mark.label}</text>
          </g>
        ))}
        <g className={INK} fontSize={14} textAnchor="middle">
          <text x={132} y={centre + 5}>Bánh 4</text>
          <text x={132 + 240 * S} y={centre + 5}>Bánh 2</text>
          <text x={132 + 390 * S} y={centre - 15}>1</text>
        </g>
      </Stage>
      <Slider label="Mặt dầu cách đáy" value={level} text={`${level} mm`} min={30} max={130} step={1} onChange={setLevel} />
      <Readings
        items={[
          { label: 'Bánh 4 ngập', value: `${vi(deep)} mm`, warn: state === 'low' || tooMuch },
          { label: 'Bánh 2', value: touches2 ? 'chạm dầu' : 'chưa chạm dầu' },
        ]}
      />
      <Verdict ok={state === 'ok'}>
        {state === 'low' && 'Răng bánh 4 chưa ngập hết, cấp chậm thiếu dầu.'}
        {state === 'under' && 'Răng bánh 4 đã ngập nhưng còn dưới vạch MIN, cần đổ thêm.'}
        {state === 'ok' && 'Mức đúng. Bánh 4 đủ dầu, còn bánh 2 vẫn khô nên cấp nhanh phải có bơm dầu riêng.'}
        {state === 'high' &&
          (touches2
            ? 'Bánh 2 vừa chạm dầu thì bánh 4 đã ngập quá 1/3 bán kính: khuấy nhiều, dầu nóng, dễ rò.'
            : 'Quá vạch MAX, bánh 4 khuấy dầu nhiều hơn cần thiết.')}
      </Verdict>
    </>
  );
}
