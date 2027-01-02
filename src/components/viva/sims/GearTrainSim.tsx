import { useState } from 'react';
import { Pause, Play, Repeat2 } from 'lucide-react';
import { RATIO_FAST, RATIO_SLOW, TEETH } from '../../../utils/liftMath';
import { BUTTON, BUTTON_PRIMARY } from '../../layout/ui';
import { INK, Stage, gearPath, useTicker, vi } from './parts';

const MM = 0.5;
const CY = 112;
const FAST = 'fill-indigo-100 stroke-indigo-600 dark:fill-indigo-950 dark:stroke-indigo-400';
const SLOW = 'fill-orange-100 stroke-orange-600 dark:fill-orange-950 dark:stroke-orange-400';
const AXES = [
  { name: 'Trục I', x: 322, speed: '715', torque: '11' },
  { name: 'Trục II', x: 247, speed: '79,4', torque: '96' },
  { name: 'Trục III', x: 127, speed: '11,9', torque: '620' },
];
const gears = [
  { id: 4, axis: 2, r: 104, path: gearPath(TEETH.z4, 2.5 * MM), tone: SLOW },
  { id: 2, axis: 1, r: 67.5, path: gearPath(TEETH.z2, 1.5 * MM), tone: FAST },
  { id: 3, axis: 1, r: 15.6, path: gearPath(TEETH.z3, 2.5 * MM), tone: SLOW },
  { id: 1, axis: 0, r: 7.5, path: gearPath(TEETH.z1, 1.5 * MM), tone: FAST },
];

/** Hai cấp bánh răng vẽ đúng tỉ lệ, quay đúng tỉ số truyền */
export function GearTrainSim() {
  const [turns, setTurns] = useState(0);
  const [running, setRunning] = useState(false);
  const [way, setWay] = useState(1);
  // Số vòng kể từ lần đảo chiều gần nhất, khác với góc đang đứng của bánh
  const [counted, setCounted] = useState(0);
  useTicker(running, (seconds) => {
    setTurns((t) => t + seconds * way);
    setCounted((t) => t + seconds);
  });

  const ratios = [1, -1 / RATIO_FAST, 1 / (RATIO_FAST * RATIO_SLOW)];

  return (
    <>
      <Stage viewBox="0 0 360 250" label="Bánh 1 kéo bánh 2, bánh 3 cùng trục với bánh 2 kéo bánh 4">
        {gears.map((gear) => (
          <g key={gear.id} transform={`translate(${AXES[gear.axis].x} ${CY})`}>
            <g transform={`rotate(${(turns * ratios[gear.axis] * 360).toFixed(2)})`}>
              <path d={gear.path} className={gear.tone} strokeWidth={gear.id === 1 ? 1 : 1.2} />
              {/* Vạch đánh dấu để nhìn thấy bánh quay */}
              <path
                d={`M0 0V${-gear.r * 0.82}`}
                strokeWidth={gear.id === 1 ? 2 : 3}
                strokeLinecap="round"
                className="stroke-slate-700 dark:stroke-slate-200"
              />
            </g>
          </g>
        ))}
        <g className={INK} fontSize={13} textAnchor="middle">
          <text x={74} y={CY + 5}>Bánh 4</text>
          <text x={258} y={CY + 42}>Bánh 2</text>
          <text x={262} y={CY - 24}>3</text>
          <text x={342} y={CY - 10}>1</text>
          {AXES.map((a) => (
            <text key={a.name} x={a.x} y={240} fontWeight={700}>{a.name}</text>
          ))}
        </g>
      </Stage>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setRunning(!running)} className={BUTTON_PRIMARY}>
          {running ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          {running ? 'Dừng' : 'Chạy'}
        </button>
        <button type="button" onClick={() => {
            setWay(-way);
            setCounted(0);
          }} className={BUTTON}>
          <Repeat2 className="h-4 w-4" aria-hidden /> Đảo chiều
        </button>
      </div>

      <table className="w-full text-left tabular-nums">
        <thead>
          <tr className="text-sm text-slate-600 dark:text-slate-400">
            <th className="py-1 font-normal">Trục</th>
            <th className="font-normal">Đã quay</th>
            <th className="font-normal">vg/ph</th>
            <th className="font-normal">N.m</th>
          </tr>
        </thead>
        <tbody>
          {AXES.map((a, i) => (
            <tr key={a.name} className="border-t border-slate-200 dark:border-slate-800">
              <th className="py-2 font-semibold">{a.name}</th>
              <td>
                {vi(counted * Math.abs(ratios[i]), 2)} {ratios[i] * way > 0 ? '↻' : '↺'}
              </td>
              <td>{a.speed}</td>
              <td>{a.torque}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
