import { useState } from 'react';
import { Segmented } from '../../layout/ui';
import { Arrow, INK, LINE, Readings, Stage, Verdict, vi } from './parts';

const LEVEL = {
  fast: { ft: 738.02, fr: 268.62, driver: 'Bánh 1', driven: 'Bánh 2' },
  slow: { ft: 3089.3, fr: 1124.4, driver: 'Bánh 3', driven: 'Bánh 4' },
};
const CX = 196;
const CY = 124;

function Turn({ x, r, way }: { x: number; r: number; way: number }) {
  // Cung tròn trên đỉnh bánh, đầu mũi tên theo chiều quay
  const end = way > 0 ? 1 : -1;
  return (
    <g className={LINE} fill="none" strokeWidth={2.5}>
      <path d={`M${x - r * 0.6} ${CY - r * 0.8}A${r} ${r} 0 0 1 ${x + r * 0.6} ${CY - r * 0.8}`} />
      <path d={`M${x + end * r * 0.6} ${CY - r * 0.8}l${-end * 9} 1M${x + end * r * 0.6} ${CY - r * 0.8}l${-end * 1} -9`} />
    </g>
  );
}

/** Lực ở chỗ ăn khớp, tách riêng từng bánh, khi nâng và khi hạ */
export function GearForceSim() {
  const [level, setLevel] = useState<'fast' | 'slow'>('slow');
  const [side, setSide] = useState<'driver' | 'driven'>('driver');
  const [way, setWay] = useState<'up' | 'down'>('up');
  const { ft, fr, driver, driven } = LEVEL[level];
  const onDriver = side === 'driver';
  // Khi nâng, bánh dẫn quay thuận kim đồng hồ: chỗ ăn khớp đi lên, răng bánh kia cản lại nên đẩy nó xuống.
  // Khi hạ, hàng vẫn kéo về phía cũ nên lực không đổi chiều, chỉ chiều quay đổi.
  const down = onDriver ? 1 : -1;
  const spin = way === 'up' ? 1 : -1;
  const big = 'fill-orange-500/15 stroke-orange-600 dark:stroke-orange-400';
  const small = 'fill-indigo-500/15 stroke-indigo-600 dark:stroke-indigo-400';

  return (
    <>
      <Segmented
        label="Cấp bánh răng"
        value={level}
        onChange={setLevel}
        options={[
          { value: 'fast', label: 'Cấp nhanh' },
          { value: 'slow', label: 'Cấp chậm' },
        ]}
        className="w-full"
      />
      <Stage viewBox="0 0 360 250" label={`Lực vòng và lực hướng tâm tác dụng lên ${onDriver ? driver : driven}`}>
        <circle cx={CX - 96} cy={CY} r={96} className={big} strokeWidth={2} opacity={onDriver ? 0.35 : 1} />
        <circle cx={CX + 54} cy={CY} r={54} className={small} strokeWidth={2} opacity={onDriver ? 1 : 0.35} />
        <Turn x={CX - 96} r={72} way={-spin} />
        <Turn x={CX + 54} r={36} way={spin} />
        <Arrow x={CX} y={CY} dx={0} dy={down * 84} tone="blue" />
        <Arrow x={CX} y={CY} dx={(onDriver ? 1 : -1) * 84 * (fr / ft)} dy={0} tone="orange" />
        <circle cx={CX} cy={CY} r={4} className={INK} />
        <g className={INK} fontSize={13}>
          <text x={CX - 96} y={CY + 34} textAnchor="middle" fontWeight={onDriver ? 400 : 700}>{driven}</text>
          <text x={CX + 62} y={CY + 30} textAnchor="middle" fontWeight={onDriver ? 700 : 400}>{driver}</text>
          <text x={CX + 8} y={CY + down * 92 + 5}>Lực vòng</text>
          <text x={onDriver ? CX + 36 : CX - 36} y={CY + 5} textAnchor={onDriver ? 'start' : 'end'}>Hướng tâm</text>
        </g>
      </Stage>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Segmented
          label="Xem lực trên bánh"
          value={side}
          onChange={setSide}
          options={[
            { value: 'driver', label: driver },
            { value: 'driven', label: driven },
          ]}
          className="w-full"
        />
        <Segmented
          label="Chiều chạy"
          value={way}
          onChange={setWay}
          options={[
            { value: 'up', label: 'Đang nâng' },
            { value: 'down', label: 'Đang hạ' },
          ]}
          className="w-full"
        />
      </div>
      <Readings
        items={[
          { label: 'Lực vòng', value: `${vi(ft)} N` },
          { label: 'Lực hướng tâm', value: `${vi(fr)} N` },
          { label: 'Lực dọc trục', value: '0 N' },
        ]}
      />
      <Verdict ok>
        {way === 'up'
          ? 'Hai bánh đẩy nhau bằng hai lực bằng nhau, ngược chiều. Đổi bánh để xem.'
          : 'Chiều quay đổi nhưng lực vẫn ở phía cũ, vì hàng luôn kéo xuống. Độ lớn khi hạ nhỏ hơn số ở trên, vốn tính cho lúc nâng.'}
      </Verdict>
    </>
  );
}
