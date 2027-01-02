import type { Hand as Side } from '../../lib/notation.js';
import { isBlack, keyLabel } from '../../lib/music';
import { settingsStore, useStore } from '../../lib/storage';
import type { Keyboard, KeyGeometry } from '../keyboard/Keyboard';
import { SimKeys, useTween } from './parts';

/** Đầu ngón nằm sâu bao nhiêu trên phím trắng, từ ngón cái tới ngón út */
const DEPTH = [0.84, 0.66, 0.6, 0.65, 0.76];

/** Bề ngang một ngón, gần bằng một phím trắng như tay thật */
const sizeOf = (unit: number) => Math.min(unit, 70);
/** Cổ tay nằm dưới mép phím bấy nhiêu lần bề ngang ngón */
const WRIST = 2.35;

interface HandProps {
  geometry: KeyGeometry;
  side: Side;
  /** Phím dưới từng ngón 1–5 */
  keys: number[];
  /** Ngón đang bấm */
  down?: ReadonlySet<number>;
  /** Ngón đang luồn hoặc vắt qua */
  crossing?: number | null;
  /** Bàn tay đứng theo các ngón này; mặc định là ngón 2, 3, 4 */
  anchor?: number[];
}

/** Bàn tay nhìn từ trên xuống, đầu ngón khớp với phím */
function Hand({ geometry, side, keys, down, crossing = null, anchor = [2, 3, 4] }: HandProps) {
  const { unit, height } = geometry;
  const size = sizeOf(unit);
  const turn = side === 'rh' ? 1 : -1;
  const xs = keys.map(geometry.spot);
  const center = anchor.reduce((sum, finger) => sum + xs[finger - 1] - turn * (finger - 3) * unit, 0) / anchor.length;
  const moving = useTween([...xs, center, ...keys.map((midi, i) => (isBlack(midi) ? 0.44 : DEPTH[i]))]);
  const tips = moving.slice(0, 5);
  const middle = moving[5];
  const depths = moving.slice(6);
  const bottom = height + size * WRIST;
  // Trên điện thoại ngón nhỏ, số vẫn phải đọc được
  const label = Math.max(11, size * 0.3);

  const fingers = tips.map((x, i) => {
    const finger = i + 1;
    const y = depths[i] * height + (down?.has(finger) ? 5 : 0);
    const spread = (finger - 3) * turn * size * 0.78;
    const base = finger === 1 ? { x: middle - turn * size * 1.15, y: height + size * 1.55 } : { x: middle + spread, y: height + size * (finger === 5 ? 0.85 : 0.6) };
    const bend = { x: (x + base.x) / 2 + (x - base.x) * 0.2, y: (y + base.y) / 2 };
    return { finger, x, y, path: `M${base.x} ${base.y}Q${bend.x} ${bend.y} ${x} ${y}` };
  });
  const palm = [
    [middle - turn * size * 1.15, height + size * 1.55],
    [middle - turn * size * 0.78, height + size * 0.66],
    [middle + turn * size * 1.56, height + size * 0.86],
    [middle + turn * size * 1.3, bottom + size],
    [middle - turn * size * 0.95, bottom + size],
  ]
    .map((point) => point.join(' '))
    .join('L');
  const tone = side === 'rh' ? 'fill-brand-key' : 'fill-slate-400';
  // Ngón luồn nằm dưới lòng bàn tay nên vẽ trước
  const order = [...fingers].sort((a, b) => (crossing === 1 ? Number(b.finger === 1) - Number(a.finger === 1) : 0));

  return (
    <svg aria-hidden width={geometry.width} height={bottom} className="block overflow-hidden">
      <g opacity={0.8} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {[3, 0].map((edge) => (
          <g key={edge} className={edge ? 'stroke-slate-500 dark:stroke-slate-400' : 'stroke-slate-200 dark:stroke-slate-600'}>
            {order.map(({ finger, path }) => (
              <path key={finger} d={path} strokeWidth={size * (finger === 1 ? 0.7 : 0.62) + edge} />
            ))}
            <path d={`M${palm}Z`} className={edge ? '' : 'fill-slate-200 dark:fill-slate-600'} strokeWidth={size * 0.5 + edge} />
          </g>
        ))}
      </g>
      {fingers.map(({ finger, x, y }) => {
        const pressed = down?.has(finger);
        return (
          <g key={finger}>
            <circle cx={x} cy={y} r={Math.max(7.5, size * (pressed ? 0.3 : 0.25))} className={pressed ? 'fill-brand-mid' : finger === crossing ? 'fill-rose-600' : tone} />
            <text x={x} y={y + label * 0.35} textAnchor="middle" fontSize={label} fontWeight={700} className={!pressed && finger === crossing ? 'fill-white' : 'fill-black'}>
              {finger}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Đàn có một hoặc hai bàn tay đặt lên phím, tên nốt nằm phía trên để tay không che */
export function HandKeys({ hands, ...props }: { hands: Omit<HandProps, 'geometry'>[] } & Parameters<typeof Keyboard>[0]) {
  const { noteNames } = useStore(settingsStore);
  const { low = 48, high = 84 } = props;
  return (
    <SimKeys
      {...props}
      labelOf={() => null}
      above={(geometry) => (
        <div className="relative h-6 text-xs font-semibold text-slate-600 dark:text-slate-400">
          {Array.from({ length: high - low + 1 }, (_, i) => low + i)
            .filter((midi) => !isBlack(midi))
            .map((midi) => (
              <span key={midi} className="absolute -translate-x-1/2" style={{ left: geometry.x(midi) ?? -99 }}>
                {keyLabel(midi, noteNames)}
              </span>
            ))}
        </div>
      )}
      overlay={(geometry) => hands.map((hand) => <div key={hand.side} className="absolute inset-x-0 top-0"><Hand geometry={geometry} {...hand} /></div>)}
      below={(geometry) => <div style={{ height: sizeOf(geometry.unit) * WRIST }} />}
    />
  );
}
