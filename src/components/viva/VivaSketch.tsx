import type { VivaSketch as Sketch } from '../../types/viva';

const FRAME =
  'mx-auto block w-full max-w-xl rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-950';
const INK = 'fill-slate-800 dark:fill-slate-100';
const LINE = 'stroke-slate-500 dark:stroke-slate-400';

const vi = (n: number) => String(n).replace('.', ',');

/** Hai cấp bánh răng vẽ đúng tỉ lệ (1 mm = 0,5 đơn vị) */
function Chain({ values }: { values?: boolean }) {
  const axes = [
    { x: 120, name: 'Trục III', speed: '11,89 vg/ph', torque: '620 N.m' },
    { x: 240, name: 'Trục II', speed: '79,44 vg/ph', torque: '96 N.m' },
    { x: 315, name: 'Trục I', speed: '715 vg/ph', torque: '11 N.m' },
  ];
  const gears = [
    { n: 4, axis: 0, d: 417.5, slow: true },
    { n: 2, axis: 1, d: 270, slow: false },
    { n: 3, axis: 1, d: 62.5, slow: true },
    { n: 1, axis: 2, d: 30, slow: false },
  ];
  return (
    <svg viewBox={`0 0 360 ${values ? 282 : 246}`} className={FRAME} role="img" aria-label="Hai cấp bánh răng: bánh 1 kéo bánh 2, bánh 3 kéo bánh 4">
      {gears.map(({ n, axis, d, slow }) => (
        <circle
          key={n}
          cx={axes[axis].x}
          cy={112}
          r={d / 4}
          strokeWidth={2}
          className={slow ? 'fill-orange-500/15 stroke-orange-600 dark:stroke-orange-400' : 'fill-indigo-500/15 stroke-indigo-600 dark:stroke-indigo-400'}
        />
      ))}
      <g className={INK} fontSize={12} textAnchor="middle">
        <text x={60} y={116}>Bánh 4</text>
        <text x={240} y={66}>Bánh 2</text>
        <text x={240} y={116}>3</text>
        <text x={315} y={116}>1</text>
        {axes.map((a) => (
          <g key={a.name}>
            <text x={a.x} y={240} fontWeight={700}>{a.name}</text>
            {values && <text x={a.x} y={257}>{a.speed}</text>}
            {values && <text x={a.x} y={274}>{a.torque}</text>}
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Mặt cắt then 18×11 trên trục Ø60, 1 mm = 2,6 đơn vị */
function Key({ blank }: { blank?: boolean }) {
  const k = 2.6;
  const top = 100 - 30 * k; // đỉnh trục
  return (
    <svg viewBox="0 0 320 200" className={FRAME} role="img" aria-label={blank ? 'Mặt cắt then của bánh răng 4' : 'Mặt cắt then 18 nhân 11 trên trục 60'}>
      <circle cx={110} cy={100} r={30 * k} className={`fill-slate-200 dark:fill-slate-800 ${LINE}`} strokeWidth={2} />
      <rect x={110 - 9 * k} y={top - 4 * k} width={18 * k} height={11 * k} className="fill-orange-500/30 stroke-orange-600 dark:stroke-orange-400" strokeWidth={2} />
      <path d={`M${110 + 9 * k} ${top - 2 * k}H200M${110 + 9 * k} ${top + 4 * k}H200`} className={LINE} strokeWidth={1} />
      <g className={INK} fontSize={12}>
        <text x={110} y={106} textAnchor="middle">Trục Ø60</text>
        <text x={110} y={top + 3 * k} textAnchor="middle">{blank ? '? × ?' : '18 × 11'}</text>
        <text x={204} y={top - 2 * k + 4}>{blank ? 'Phần trong mayơ' : '4 mm trong mayơ'}</text>
        <text x={204} y={top + 4 * k + 4}>{blank ? 'Phần trong trục' : '7 mm trong trục'}</text>
        {!blank && <text x={204} y={88}>Then dài 70</text>}
        {!blank && <text x={204} y={105}>Chịu tải 52</text>}
      </g>
    </svg>
  );
}

function Cycle({ title, pulsating }: { title: string; pulsating?: boolean }) {
  const wave = (mid: number, amp: number) =>
    Array.from({ length: 121 }, (_, i) => `${i ? 'L' : 'M'}${30 + i * 2.1} ${(mid - amp * Math.sin((i / 120) * 6 * Math.PI)).toFixed(1)}`).join('');
  return (
    <svg viewBox="0 0 320 176" className={FRAME} role="img" aria-label={title}>
      <text x={12} y={16} fontSize={12} fontWeight={700} className={INK}>{title}</text>
      <path d="M30 90H300M30 32V148" className={LINE} strokeWidth={1} />
      <path d={wave(90, 46)} fill="none" strokeWidth={2.5} className="stroke-orange-600 dark:stroke-orange-400" />
      {pulsating && <path d={wave(67, 23)} fill="none" strokeWidth={2.5} strokeDasharray="5 4" className="stroke-indigo-600 dark:stroke-indigo-400" />}
      <g fontSize={12} className={INK}>
        <text x={14} y={48}>+</text>
        <text x={14} y={142}>−</text>
        <text x={14} y={94}>0</text>
        <text x={30} y={168}>{pulsating ? 'Nét liền: khi tính, đổi dấu. Nét đứt: thực tế.' : 'Lúc kéo (+), lúc nén (−), mỗi vòng một lần'}</text>
      </g>
    </svg>
  );
}

function Fit({ title, zones }: { title: string; zones: { label: string; low: number; high: number }[] }) {
  const max = Math.max(0, ...zones.map((z) => z.high));
  const min = Math.min(0, ...zones.map((z) => z.low));
  const y = (v: number) => 44 + ((max - v) / (max - min)) * 120;
  const step = 290 / zones.length;
  const signed = (n: number) => (n > 0 ? `+${vi(n)}` : n < 0 ? `−${vi(-n)}` : '0');
  return (
    <svg viewBox="0 0 330 204" className={FRAME} role="img" aria-label={`Miền dung sai ${title}`}>
      <text x={12} y={16} fontSize={12} fontWeight={700} className={INK}>{title}, đơn vị µm</text>
      {zones.map((z, i) => {
        const cx = 30 + step * (i + 0.5);
        const shaft = /^(Trục|Then|Nắp|Vòng ngoài)/.test(z.label);
        return (
          <g key={z.label} fontSize={11} textAnchor="middle">
            <rect
              x={cx - 24}
              y={y(z.high)}
              width={48}
              height={y(z.low) - y(z.high)}
              strokeWidth={2}
              className={shaft ? 'fill-orange-500/25 stroke-orange-600 dark:stroke-orange-400' : 'fill-indigo-500/25 stroke-indigo-600 dark:stroke-indigo-400'}
            />
            <text x={cx} y={y(z.high) - 5} className={INK}>{signed(z.high)}</text>
            <text x={cx} y={Math.abs(y(z.low) + 9 - y(0)) < 8 ? y(0) + 13 : y(z.low) + 13} className={INK}>{signed(z.low)}</text>
            <text x={cx} y={198} className={INK}>{z.label}</text>
          </g>
        );
      })}
      <path d={`M18 ${y(0)}H320`} className={LINE} strokeWidth={1.5} strokeDasharray="6 3" />
      <text x={6} y={y(0) + 4} fontSize={11} className={INK}>0</text>
    </svg>
  );
}

/** `blank`: giấu các con số cần nhớ trên hình */
export function VivaSketch({ sketch, blank }: { sketch: Sketch; blank?: boolean }) {
  switch (sketch.kind) {
    case 'chain':
      return <Chain values={sketch.values} />;
    case 'key':
      return <Key blank={blank} />;
    case 'cycle':
      return <Cycle title={sketch.title} pulsating={sketch.pulsating} />;
    case 'fit':
      return <Fit title={sketch.title} zones={sketch.zones} />;
  }
}
