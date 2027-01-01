import { useMemo, useState } from 'react';
import { teethFor } from '../../../utils/liftMath';
import { Segmented } from '../../layout/ui';
import { INK, METAL, Readings, Stage, Verdict, gearPath, vi } from './parts';

const STAGE = {
  fast: { axis: 150, ratio: 9, modules: ['1.5', '2', '2.5', '3'], chosen: '1.5', scale: 5.4 },
  slow: { axis: 240, ratio: 6.65, modules: ['2.5', '3', '4'], chosen: '2.5', scale: 2.65 },
};

/** Giữ khoảng cách trục, đổi mô đun để thấy răng to ra thì số răng ít đi */
export function ModuleSim() {
  const [level, setLevel] = useState<'fast' | 'slow'>('fast');
  const [picked, setPicked] = useState('1.5');
  const { axis, ratio, modules, chosen, scale } = STAGE[level];
  const m = Number(picked);
  const { z1, z2 } = teethFor(axis, ratio, m);
  const small = useMemo(() => gearPath(z1, m * scale), [z1, m, scale]);
  const big = useMemo(() => gearPath(z2, m * scale), [z2, m, scale]);
  // Vành bánh nhỏ luôn to như nhau vì khoảng cách trục và tỉ số truyền giữ nguyên
  const contact = 150;

  return (
    <>
      <Segmented
        label="Cấp bánh răng"
        value={level}
        onChange={(value) => {
          setLevel(value);
          setPicked(STAGE[value].chosen);
        }}
        options={[
          { value: 'fast', label: 'Cấp nhanh' },
          { value: 'slow', label: 'Cấp chậm' },
        ]}
        className="w-full"
      />
      <Stage viewBox="0 0 360 220" label={`Bánh nhỏ ${z1} răng ăn khớp bánh lớn ${z2} răng`}>
        <g transform={`translate(${contact - (z2 * m * scale) / 2} 110) rotate(${180 / z2})`}>
          <path d={big} className={METAL} strokeWidth={1.5} />
        </g>
        <g transform={`translate(${contact + (z1 * m * scale) / 2} 110) rotate(180)`}>
          <path d={small} className="fill-indigo-200 stroke-indigo-600 dark:fill-indigo-900 dark:stroke-indigo-400" strokeWidth={1.5} />
        </g>
        <g className={INK} fontSize={14} textAnchor="middle">
          <text x={62} y={106}>Bánh lớn</text>
          <text x={62} y={126} fontWeight={700}>{z2} răng</text>
          <text x={contact + (z1 * m * scale) / 2} y={106}>Bánh nhỏ</text>
          <text x={contact + (z1 * m * scale) / 2} y={126} fontWeight={700}>{z1} răng</text>
        </g>
      </Stage>
      <div>
        <p className="mb-2">Mô đun (mm)</p>
        <Segmented
          label="Mô đun"
          value={picked}
          onChange={setPicked}
          options={modules.map((value) => ({ value, label: value.replace('.', ',') }))}
          className="w-full"
        />
      </div>
      <Readings
        items={[
          { label: 'Tỉ số truyền', value: vi(z2 / z1, 2) },
          { label: 'Khoảng cách trục', value: `${vi((m * (z1 + z2)) / 2)} mm` },
        ]}
      />
      <Verdict ok={z1 >= 17}>
        {z1 < 17
          ? `Bánh nhỏ còn ${z1} răng, dưới 17 nên khi cắt răng dễ bị khuyết chân. Không dùng.`
          : picked === chosen
            ? `Đây là phương án của đồ án: ${z1} răng, không bị cắt chân răng.`
            : `${z1} răng vẫn được. Đồ án lấy ${chosen.replace('.', ',')}: răng nhỏ hơn nhưng nhiều hơn nên chạy êm hơn, và kiểm bền vẫn đạt.`}
      </Verdict>
    </>
  );
}
