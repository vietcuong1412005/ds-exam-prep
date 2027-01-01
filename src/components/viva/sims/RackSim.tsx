import { useState } from 'react';
import { LIFT } from '../../../utils/liftMath';
import { BLUE, INK, METAL, Readings, Slider, Stage, gearPath, vi } from './parts';

const SCALE = 0.46;
const RADIUS = (LIFT.rackGearMm / 2) * SCALE;
const PITCH = Math.PI * 8 * SCALE;
const TURN = Math.PI * LIFT.rackGearMm;
const GEAR = gearPath(20, 8 * SCALE);
const START = 276;
const RACK_X = 96;

// Răng thanh răng lệch nửa bước so với bánh răng để hai bên khớp nhau
const rackTeeth = Array.from({ length: 29 }, (_, i) => START + PITCH * (i - 23.5))
  .map((y) => {
    const m = 8 * SCALE;
    const tip = PITCH / 4 - m * 0.364;
    const root = PITCH / 4 + 1.25 * m * 0.364;
    return `M${RACK_X - 1.25 * m} ${y - root}L${RACK_X + m} ${y - tip}V${y + tip}L${RACK_X - 1.25 * m} ${y + root}Z`;
  })
  .join('');

/** Bánh răng lăn trên thanh răng đứng yên và kéo bàn nâng lên */
export function RackSim() {
  const [turns, setTurns] = useState(0.3);
  const y = START - turns * TURN * SCALE;
  const axis = RACK_X + RADIUS;

  return (
    <>
      <Stage viewBox="0 0 360 324" label="Bánh răng lăn dọc thanh răng cố định, kéo bàn nâng và hàng đi lên">
        <rect x={62} y={4} width={RACK_X - 62 - 4} height={316} className={METAL} />
        <path d={rackTeeth} className={METAL} />
        <g transform={`translate(0 ${y})`}>
          <rect x={axis} y={-6} width={196} height={12} rx={2} className={METAL} strokeWidth={1.5} />
          <rect x={232} y={-46} width={72} height={40} rx={4} className="fill-orange-500/25 stroke-orange-600 dark:stroke-orange-400" strokeWidth={2} />
          <text x={268} y={-21} textAnchor="middle" fontSize={14} className={INK}>Hàng</text>
          <g transform={`translate(${axis} 0) rotate(${-360 * turns})`}>
            <path d={GEAR} className="fill-indigo-200 stroke-indigo-600 dark:fill-indigo-900 dark:stroke-indigo-400" strokeWidth={1.5} />
            <path d={`M0 0V${-RADIUS + 8}`} strokeWidth={4} strokeLinecap="round" className="stroke-orange-600 dark:stroke-orange-400" />
            <circle r={7} className={BLUE} strokeWidth={2} />
          </g>
        </g>
        <g fontSize={13} className={INK}>
          <text x={54} y={24} textAnchor="end">Thanh</text>
          <text x={54} y={40} textAnchor="end">răng</text>
          <text x={54} y={58} textAnchor="end">đứng</text>
          <text x={54} y={74} textAnchor="end">yên</text>
        </g>
      </Stage>
      <Slider label="Quay bánh răng" value={turns} text={`${vi(turns, 2)} vòng`} min={0} max={1} step={0.01} onChange={setTurns} />
      <Readings
        items={[
          { label: 'Xe đi lên', value: `${vi(turns * TURN)} mm` },
          { label: 'Thời gian', value: `${vi((turns * TURN * 60) / (LIFT.speed * 1000), 1)} giây` },
        ]}
      />
    </>
  );
}
