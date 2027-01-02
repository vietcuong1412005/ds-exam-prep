import { useState } from 'react';
import { SHAFTS, shaftAt } from '../../../utils/liftMath';
import { Segmented } from '../../layout/ui';
import { BLUE, INK, LINE, Readings, Slider, Stage, vi } from './parts';

/** Đường kính đã chọn tại các điểm đặt lực, theo thứ tự `loads` */
const CHOSEN = [
  [25, 26.25, 25, 22],
  [30, 36, 38, 30],
  [50, 55, 60, 55, 50],
];
const START = [134, 65.5, 70.5];
const LEFT = 30;
const WIDTH = 300;
const AXIS = 136;
const S = 2;

/** N.mm sang N.m, bỏ số lẻ khi đã lớn */
const metres = (moment: number) => vi(moment / 1000, moment < 100000 ? 1 : 0);

/** Trượt dọc trục để xem mỗi chỗ cần to bao nhiêu */
export function ShaftSim() {
  const [index, setIndex] = useState('2');
  const shaft = SHAFTS[Number(index)];
  const chosen = CHOSEN[Number(index)];
  const from = shaft.loads[0].z;
  const to = shaft.loads[shaft.loads.length - 1].z;
  const [z, setZ] = useState(START[2]);
  const x = (at: number) => LEFT + ((at - from) / (to - from)) * WIDTH;
  const here = shaftAt(shaft, z);

  const samples = Array.from({ length: 121 }, (_, i) => from + ((to - from) * i) / 120);
  const half = (at: number) => (shaftAt(shaft, at).diameter / 2) * S;
  const outline = `M${samples.map((at) => `${x(at)} ${AXIS - half(at)}`).join('L')}L${[...samples]
    .reverse()
    .map((at) => `${x(at)} ${AXIS + half(at)}`)
    .join('L')}Z`;

  return (
    <>
      <Segmented
        label="Trục"
        value={index}
        onChange={(value) => {
          setIndex(value);
          setZ(START[Number(value)]);
        }}
        options={SHAFTS.map((s, i) => ({ value: String(i), label: s.name }))}
        className="w-full"
      />
      <Stage viewBox="0 0 360 250" label={`Đường kính cần dọc theo ${shaft.name}, lớn nhất ở chỗ mô-men lớn nhất`}>
        <path d={outline} className={BLUE} strokeWidth={2} />
        <path d={`M${LEFT - 14} ${AXIS}H${LEFT + WIDTH + 14}`} className={LINE} strokeDasharray="10 3 2 3" />
        {shaft.loads.map((load, i) => (
          <g key={load.z}>
            <path
              d={`M${x(load.z)} ${AXIS - (chosen[i] / 2) * S}V${AXIS + (chosen[i] / 2) * S}`}
              strokeWidth={4}
              strokeLinecap="round"
              className="stroke-orange-600 dark:stroke-orange-400"
            />
            <text x={x(load.z)} y={AXIS + 82} textAnchor="middle" fontSize={13} className={INK}>{load.name}</text>
            <text x={x(load.z)} y={AXIS + 99} textAnchor="middle" fontSize={13} fontWeight={700} className={INK}>
              {vi(chosen[i], 2)}
            </text>
          </g>
        ))}
        <path d={`M${x(z)} 50V${AXIS + 66}`} className="stroke-slate-900 dark:stroke-white" strokeWidth={1.5} strokeDasharray="4 3" />
        <circle cx={x(z)} cy={50} r={5} className={INK} />
        <g fontSize={13} className={INK}>
          <rect x={14} y={13} width={14} height={11} className={BLUE} strokeWidth={1.5} />
          <text x={34} y={23}>Cần theo sức bền</text>
          <path d="M183 12V26" strokeWidth={4} strokeLinecap="round" className="stroke-orange-600 dark:stroke-orange-400" />
          <text x={192} y={23}>Đã chọn (mm)</text>
        </g>
      </Stage>
      <Slider label="Trượt dọc trục" value={z} text={`${vi(z - from)} mm từ đầu trái`} min={from} max={to} step={0.5} onChange={setZ} />
      <Readings
        items={[
          { label: 'Mô-men uốn', value: `${metres(here.bending)} N.m` },
          { label: 'Mô-men xoắn', value: `${metres(Math.abs(here.torque))} N.m` },
          { label: 'Cần ít nhất', value: `Ø${vi(here.diameter, 1)}` },
        ]}
      />
    </>
  );
}
