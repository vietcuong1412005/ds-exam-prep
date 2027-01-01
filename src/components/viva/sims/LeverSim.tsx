import { useState } from 'react';
import { LIFT, liftForces } from '../../../utils/liftMath';
import { Arrow, INK, LINE, METAL, Readings, Slider, Stage, vi } from './parts';

const S = 0.155;
const COLUMN = 126;
const BACK = COLUMN - 14;
const TOP = 96;
const BOTTOM = TOP + LIFT.rollerMm * S;
/** Mọi mũi tên cùng một tỉ lệ để thấy phản lực lớn hơn trọng lượng bao nhiêu */
const FORCE = 92 / 21582;

/** Kéo hàng ra xa cột, xem phản lực ở con lăn thay đổi */
export function LeverSim() {
  const [at, setAt] = useState(LIFT.armMm);
  const { carriage, load, roller, weight } = liftForces(LIFT.loadKg, at);
  const x = COLUMN + 8 + at * S;
  const mid = COLUMN + 8 + (LIFT.armMm / 2) * S;
  const push = roller * FORCE;

  return (
    <>
      <Stage viewBox="0 0 360 236" label="Hàng đặt xa cột làm xe muốn lật, hai cụm con lăn giữ lại">
        <rect x={COLUMN - 6} y={8} width={12} height={220} className={METAL} />
        <path
          d={`M${COLUMN + 16} ${TOP}V${BOTTOM}H${COLUMN + 14 + LIFT.armMm * S}`}
          fill="none"
          strokeWidth={6}
          className="stroke-slate-400 dark:stroke-slate-500"
        />
        <rect x={x - 22} y={BOTTOM - 37} width={44} height={34} rx={4} className="fill-orange-500/25 stroke-orange-600 dark:stroke-orange-400" strokeWidth={2} />
        <text x={x} y={BOTTOM - 15} textAnchor="middle" fontSize={13} className={INK}>Hàng</text>
        {/* Xe muốn đổ ra ngoài: cụm trên móc phía sau cột giữ lại, cụm dưới tì vào mặt trước */}
        <path d={`M${COLUMN + 16} ${TOP}H${BACK}`} strokeWidth={6} className="stroke-slate-400 dark:stroke-slate-500" />
        <circle cx={BACK} cy={TOP} r={8} className={`fill-white dark:fill-slate-950 ${LINE}`} strokeWidth={3} />
        <circle cx={COLUMN + 14} cy={BOTTOM} r={8} className={`fill-white dark:fill-slate-950 ${LINE}`} strokeWidth={3} />
        <Arrow x={BACK} y={TOP} dx={-push} dy={0} tone="blue" />
        <Arrow x={COLUMN + 14} y={BOTTOM} dx={push} dy={0} tone="blue" />
        <Arrow x={mid} y={BOTTOM + 4} dx={0} dy={carriage * FORCE} tone="orange" />
        <Arrow x={x} y={BOTTOM + 4} dx={0} dy={load * FORCE} tone="orange" />
        <g fontSize={13} className={INK}>
          <text x={8} y={24}>Cột</text>
          <text x={8} y={TOP - 14}>Con lăn trên</text>
          <text x={8} y={BOTTOM + 5}>Con lăn dưới</text>
          <text x={mid} y={BOTTOM + 34} textAnchor="middle">300 kg</text>
          <text x={x} y={BOTTOM + (Math.abs(x - mid) < 52 ? 52 : 37)} textAnchor="middle">400 kg</text>
        </g>
      </Stage>
      <Slider label="Hàng cách cột" value={at} text={`${vi(at)} mm`} min={300} max={1200} step={50} onChange={setAt} />
      <Readings
        items={[
          { label: 'Tổng trọng lượng', value: `${vi(weight)} N` },
          { label: 'Lực ở mỗi cụm con lăn', value: `${vi(roller)} N` },
        ]}
      />
    </>
  );
}
