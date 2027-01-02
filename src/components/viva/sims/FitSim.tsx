import { useState } from 'react';
import { Shuffle } from 'lucide-react';
import { BUTTON_PRIMARY, Segmented } from '../../layout/ui';
import { BLUE, INK, LINE, ORANGE, Readings, Stage, Verdict, vi } from './parts';

/** Miền dung sai theo ISO 286, µm */
const FITS = {
  gear: { tab: 'Bánh răng', name: 'Ø60 H7/k6', hole: [0, 30], shaft: [2, 21], holeName: 'Lỗ bánh răng', shaftName: 'Trục', why: 'Chỗ này có lúc hở nhẹ, có lúc dôi nhẹ. Nhờ vậy bánh răng vừa đồng tâm vừa tháo được, còn mô-men đã có then truyền.' },
  cover: { tab: 'Nắp ổ', name: 'Ø120 H7/d11', hole: [0, 35], shaft: [-340, -120], holeName: 'Lỗ vỏ hộp', shaftName: 'Nắp ổ', why: 'Luôn hở. Nắp chỉ chặn và che kín nên lắp lỏng cho dễ tháo.' },
  sleeve: { tab: 'Bạc', name: 'Ø50 D8/k6', hole: [80, 119], shaft: [2, 18], holeName: 'Lỗ bạc', shaftName: 'Trục', why: 'Luôn hở, bạc trượt vào dễ dàng. Trục vẫn giữ k6 nên không phải mài thành nhiều cỡ.' },
  key: { tab: 'Then', name: 'Rộng 18 P9/h9', hole: [-61, -18], shaft: [-43, 0], holeName: 'Rãnh then', shaftName: 'Then', why: 'Thường dôi, then ngồi sít trong rãnh nên không lắc khi đổi chiều quay.' },
};
type Fit = keyof typeof FITS;

const TOP = 42;
const HEIGHT = 130;
const signed = (n: number) => (n > 0 ? `+${vi(n)}` : n < 0 ? `−${vi(-n)}` : '0');
const pick = ([low, high]: number[]) => Math.round(low + Math.random() * (high - low));

/** Gia công thử từng cặp lỗ và trục, xem lắp vào hở hay dôi */
export function FitSim() {
  const [fit, setFit] = useState<Fit>('gear');
  const [pair, setPair] = useState<[number, number]>([18, 12]);
  const { name, hole, shaft, holeName, shaftName, why } = FITS[fit];
  const max = Math.max(hole[1], shaft[1], 0);
  const min = Math.min(hole[0], shaft[0], 0);
  const y = (v: number) => TOP + ((max - v) / (max - min)) * HEIGHT;
  const gap = pair[0] - pair[1];

  const zones = [
    { x: 84, zone: hole, label: holeName, at: pair[0], tone: BLUE, dot: 'fill-indigo-600 dark:fill-indigo-400' },
    { x: 216, zone: shaft, label: shaftName, at: pair[1], tone: ORANGE, dot: 'fill-orange-600 dark:fill-orange-400' },
  ];

  return (
    <>
      <Segmented
        label="Mối lắp"
        value={fit}
        onChange={(value) => {
          setFit(value);
          setPair([pick(FITS[value].hole), pick(FITS[value].shaft)]);
        }}
        options={(Object.keys(FITS) as Fit[]).map((value) => ({ value, label: FITS[value].tab }))}
        className="w-full [&>button]:px-1"
      />
      <Stage viewBox="0 0 360 226" label={`Miền dung sai ${name}`}>
        <text x={14} y={22} fontSize={14} fontWeight={700} className={INK}>{name}</text>
        {zones.map(({ x, zone, label, at, tone, dot }) => (
          <g key={label}>
            <rect x={x} y={y(zone[1])} width={76} height={y(zone[0]) - y(zone[1])} className={tone} strokeWidth={2} />
            <circle cx={x + 38} cy={y(at)} r={6} className={dot} />
            <g fontSize={12} className={INK}>
              <text x={x + 82} y={y(zone[1]) + (y(zone[1]) < y(0) + 6 && y(zone[1]) > y(0) - 6 ? -4 : 4)}>{signed(zone[1])}</text>
              <text x={x + 82} y={y(zone[0]) + (Math.abs(y(zone[0]) - y(0)) < 12 ? (zone[0] < 0 ? 12 : -4) : 4)}>{signed(zone[0])}</text>
            </g>
            <text x={x + 38} y={214} textAnchor="middle" fontSize={13} className={INK}>{label}</text>
          </g>
        ))}
        <path d={`M62 ${y(0)}H340`} className={LINE} strokeWidth={1.5} strokeDasharray="6 4" />
        <text x={56} y={y(0) + 4} textAnchor="end" fontSize={12} className={INK}>0 µm</text>
      </Stage>
      <button type="button" onClick={() => setPair([pick(hole), pick(shaft)])} className={BUTTON_PRIMARY}>
        <Shuffle className="h-4 w-4" aria-hidden /> Gia công một cặp khác
      </button>
      <Readings
        items={[
          { label: holeName, value: `${signed(pair[0])} µm` },
          { label: shaftName, value: `${signed(pair[1])} µm` },
          { label: 'Lắp vào', value: gap > 0 ? `hở ${vi(gap)}` : gap < 0 ? `dôi ${vi(-gap)}` : 'vừa khít' },
        ]}
      />
      <Verdict ok>{why}</Verdict>
    </>
  );
}
