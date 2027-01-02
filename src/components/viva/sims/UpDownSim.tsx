import { useState } from 'react';
import { LIFT, liftForces } from '../../../utils/liftMath';
import { Segmented } from '../../layout/ui';
import { Arrow, INK, METAL, Readings, Slider, Stage, vi } from './parts';

const FORCE = 92 / 7300;

/** Đổi chiều chạy, xem ma sát đổi chiều theo */
export function UpDownSim() {
  const [way, setWay] = useState<'up' | 'down'>('up');
  const [friction, setFriction] = useState(LIFT.friction);
  const { weight, drag, up, down } = liftForces(LIFT.loadKg, LIFT.armMm, friction);
  const rising = way === 'up';
  const pull = rising ? up : down;

  return (
    <>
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
      <Stage viewBox="0 0 360 272" label={`Ba lực lên xe khi ${rising ? 'nâng' : 'hạ'}`}>
        <rect x={130} y={118} width={100} height={44} rx={6} className={METAL} strokeWidth={2} />
        <text x={180} y={145} textAnchor="middle" fontSize={14} className={INK}>Xe và hàng</text>
        <Arrow x={180} y={116} dx={0} dy={-pull * FORCE} tone="blue" />
        <Arrow x={180} y={164} dx={0} dy={weight * FORCE} tone="ink" />
        <Arrow x={236} y={140} dx={0} dy={(rising ? 1 : -1) * Math.max(10, drag * FORCE)} tone="orange" />
        <g fontSize={13} className={INK}>
          <text x={192} y={36}>Lực kéo của máy</text>
          <text x={192} y={242}>Trọng lượng</text>
          <text x={248} y={145}>Ma sát</text>
        </g>
        <Arrow x={52} y={rising ? 176 : 104} dx={0} dy={rising ? -72 : 72} tone="ink" />
        <text x={52} y={202} textAnchor="middle" fontSize={13} className={INK}>Xe chạy</text>
      </Stage>
      <Readings
        items={[
          { label: 'Trọng lượng', value: `${vi(weight)} N` },
          { label: 'Ma sát', value: `${rising ? '+' : '−'} ${vi(drag)} N` },
          { label: 'Lực kéo', value: `${vi(pull)} N` },
        ]}
      />
      <Slider label="Hệ số ma sát con lăn" value={friction} text={vi(friction, 2)} min={0.01} max={0.1} step={0.01} onChange={setFriction} />
    </>
  );
}
