import { useState } from 'react';
import { BEARINGS, NEEDED_HOURS, bearingHours } from '../../../utils/liftMath';
import { Segmented } from '../../layout/ui';
import { Arrow, INK, METAL, Readings, Slider, Stage, Verdict, vi } from './parts';

/** Tăng tải lên ổ, xem tuổi thọ tụt nhanh thế nào */
export function BearingSim() {
  const [code, setCode] = useState('305');
  const [factor, setFactor] = useState(1);
  const bearing = BEARINGS.find((b) => b.code === code)!;
  const times = bearingHours(bearing, factor) / NEEDED_HOURS;
  const ok = times >= 1;
  const S = 1.15;
  const outer = (bearing.outer / 2) * S;
  const bore = (bearing.bore / 2) * S;
  const track = (outer + bore) / 2;
  const wall = (outer - bore) * 0.27;
  const ball = (outer - bore) * 0.27;

  return (
    <>
      <Segmented
        label="Ổ lăn"
        value={code}
        onChange={setCode}
        options={BEARINGS.map((b) => ({ value: b.code, label: `Ổ ${b.code}` }))}
        className="w-full"
      />
      <Stage viewBox="0 0 360 216" label={`Ổ bi ${code} lỗ ${bearing.bore}, ngoài ${bearing.outer} mm, chịu tải từ trên xuống`}>
        <g transform="translate(134 134)">
          <circle r={outer} className={METAL} strokeWidth={2} />
          <circle r={outer - wall} className="fill-white stroke-slate-500 dark:fill-slate-950 dark:stroke-slate-400" strokeWidth={1.5} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * 2 * Math.PI + Math.PI / 2;
            // Viên nằm dưới trục gánh tải nhiều nhất
            const loaded = Math.max(0, Math.sin(a));
            return (
              <g key={i}>
                <circle cx={track * Math.cos(a)} cy={track * Math.sin(a)} r={ball} className={METAL} strokeWidth={1.5} />
                <circle cx={track * Math.cos(a)} cy={track * Math.sin(a)} r={ball} className="fill-orange-600 dark:fill-orange-400" opacity={loaded * 0.85} />
              </g>
            );
          })}
          <circle r={bore + wall} className={METAL} strokeWidth={1.5} />
          <circle r={bore} className="fill-indigo-100 stroke-indigo-600 dark:fill-indigo-950 dark:stroke-indigo-400" strokeWidth={2} />
          <Arrow x={0} y={-outer - 14 - factor * 11} dx={0} dy={factor * 11 + 10} tone="blue" />
        </g>
        <g fontSize={14} className={INK}>
          <text x={222} y={104}>{bearing.shaft}</text>
          <text x={222} y={126}>Lỗ Ø{bearing.bore}</text>
          <text x={222} y={148}>Ngoài Ø{bearing.outer}</text>
          <text x={222} y={170}>Chịu được {vi(bearing.c, 1)} kN</text>
        </g>
      </Stage>
      <Slider label="Tải lên ổ" value={factor} text={`gấp ${vi(factor, 1)} lần`} min={1} max={4} step={0.5} onChange={setFactor} />
      <Readings
        items={[
          { label: 'Lực lên ổ', value: `${vi(bearing.q * factor)} N` },
          { label: 'Tuổi thọ so với 12.000 giờ', value: `gấp ${vi(times, times < 10 ? 1 : 0)} lần`, warn: !ok },
        ]}
      />
      <Verdict ok={ok}>
        {factor === 1
          ? 'Kéo tải lên gấp 2 rồi xem tuổi thọ.'
          : ok
            ? `Tải gấp ${vi(factor, 1)}, tuổi thọ giảm ${vi(factor ** 3, 1)} lần. Ổ vẫn đủ.`
            : `Tải gấp ${vi(factor, 1)}, tuổi thọ giảm ${vi(factor ** 3, 1)} lần. Ổ không còn đủ 12.000 giờ.`}
      </Verdict>
    </>
  );
}
