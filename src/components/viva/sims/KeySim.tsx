import { useState } from 'react';
import { keyStress } from '../../../utils/liftMath';
import { Segmented } from '../../layout/ui';
import { Arrow, INK, METAL, Readings, Stage, Verdict, vi } from './parts';

const S = 2.9;

/** Đổi chiều dài then, xem ứng suất dập */
export function KeySim() {
  const [length, setLength] = useState('70');
  const l = Number(length);
  const { working, crush, shear } = keyStress(l);
  const ok = crush <= 100;
  const x = 180 - (l * S) / 2;
  const h = 18 * S;
  const y = 96 - h / 2;
  const arrows = Math.round(working / 9);

  return (
    <>
      <Stage viewBox="0 0 360 196" label={`Then dài ${l} mm nhìn từ trên xuống, phần thẳng chịu ép dài ${working} mm`}>
        <rect x={-4} y={32} width={368} height={128} className={METAL} />
        <rect x={x} y={y} width={l * S} height={h} rx={h / 2} className="fill-orange-500/30 stroke-orange-600 dark:stroke-orange-400" strokeWidth={2} />
        <path d={`M${x + h / 2} ${y}H${x + l * S - h / 2}`} className="stroke-indigo-600 dark:stroke-indigo-400" strokeWidth={5} />
        {Array.from({ length: arrows }, (_, i) => (
          <Arrow key={i} x={x + h / 2 + ((i + 0.5) / arrows) * working * S} y={y - 28} dx={0} dy={25} tone="blue" />
        ))}
        <g fontSize={13} className={INK} textAnchor="middle">
          <text x={180} y={21}>Mayơ ép vào cạnh then</text>
          <text x={180} y={101}>Then</text>
          <text x={180} y={y + h + 20}>phần thẳng {working} mm</text>
          <text x={180} y={181}>Trục Ø60</text>
        </g>
      </Stage>
      <div>
        <p className="mb-2">Chiều dài then (mm)</p>
        <Segmented
          label="Chiều dài then"
          value={length}
          onChange={setLength}
          options={['56', '63', '70', '80'].map((value) => ({ value, label: value }))}
          className="w-full"
        />
      </div>
      <Readings
        items={[
          { label: 'Ứng suất dập, cho phép 100', value: `${vi(crush, 1)} MPa`, warn: !ok },
          { label: 'Ứng suất cắt, cho phép 60', value: `${vi(shear, 1)} MPa` },
        ]}
      />
      <Verdict ok={ok}>
        {!ok
          ? 'Then quá ngắn, cạnh then bị ép bẹp trước khi bị cắt đứt.'
          : l === 70
            ? 'Đồ án dùng then này: đạt, nhưng rất sát mức cho phép.'
            : 'Thoải mái hơn, nhưng mayơ đang dài 80 mm nên phải kéo dài thêm mới chứa được then này.'}
      </Verdict>
    </>
  );
}
