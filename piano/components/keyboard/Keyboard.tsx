import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { COMPUTER_KEYS, press, release, usePressed } from '../../lib/input';
import { isBlack, keyLabel } from '../../lib/music';
import { settingsStore, useStore } from '../../lib/storage';

export interface KeyMark {
  hand?: 'rh' | 'lh';
  finger?: number | null;
  state?: 'next' | 'bad' | 'ok';
}

/** Vị trí các phím đang hiện, tính bằng px, để vẽ thêm hình khớp với đàn */
export interface KeyGeometry {
  /** Tâm phím theo chiều ngang; null là phím đang nằm ngoài khung */
  x: (midi: number) => number | null;
  /** Như x nhưng tính cả phím ngoài khung, để hình đi qua mép không bị dồn lại */
  spot: (midi: number) => number;
  /** Bề ngang một phím trắng */
  unit: number;
  width: number;
  height: number;
}

interface KeyboardProps {
  /** Phím thấp nhất và cao nhất, phải là phím trắng */
  low?: number;
  high?: number;
  marks?: ReadonlyMap<number, KeyMark>;
  /** Hình minh họa trong bài giảng: luôn hiện tên nốt, thấp hơn đàn chính */
  compact?: boolean;
  label?: string;
  height?: number;
  /** Số phím trắng cần thấy cùng lúc; màn hình hẹp thì phím nhỏ lại để đủ chỗ */
  fit?: number;
  /** Thay nhãn trên phím trắng; trả về null để giấu */
  labelOf?: (midi: number) => string | null;
  /** Hình vẽ ngay phía trên đàn, cùng bề ngang */
  above?: (geometry: KeyGeometry) => ReactNode;
  /** Hình vẽ đè lên phím, không chặn thao tác bấm */
  overlay?: (geometry: KeyGeometry) => ReactNode;
  below?: (geometry: KeyGeometry) => ReactNode;
}

const MIN_KEY = 34;
/** Nhỏ hơn mức này thì ngón tay khó chạm trúng */
const TIGHT_KEY = 19;
/** Hai nút dời đàn cùng khoảng cách của chúng */
const SHIFT_ROOM = 84;
const CODE_LABEL: Record<string, string> = { BracketLeft: '[', BracketRight: ']', Equal: '=' };
const codeOf = new Map(Object.entries(COMPUTER_KEYS).map(([code, midi]) => [midi, CODE_LABEL[code] ?? code.replace(/^(Key|Digit)/, '')]));

const WHITE_MARK = {
  rh: 'bg-indigo-200 dark:bg-indigo-300',
  lh: 'bg-teal-200 dark:bg-teal-300',
};
const BLACK_MARK = { rh: 'bg-indigo-500', lh: 'bg-teal-500' };
const DOT = { rh: 'bg-indigo-600', lh: 'bg-teal-600' };

/** Đàn ảo: bấm chuột, chạm nhiều ngón, vuốt qua các phím. Màn hình hẹp thì chỉ hiện một đoạn và có nút dời. */
export function Keyboard({ low = 48, high = 84, marks, compact = false, label = 'Đàn piano ảo', height: wantedHeight, fit = 0, labelOf, above, overlay, below }: KeyboardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  const pressed = usePressed();
  const { noteNames, keyLabels, computerKeys } = useStore(settingsStore);
  const pointers = useRef(new Map<number, number>());

  useLayoutEffect(() => {
    const element = frame.current!;
    const update = () => setRoom(element.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const whites = useMemo(() => {
    const list: number[] = [];
    for (let midi = low; midi <= high; midi++) if (!isBlack(midi)) list.push(midi);
    return list;
  }, [low, high]);
  const countIn = (space: number) => Math.min(whites.length, Math.max(8, Math.floor(space / (compact ? TIGHT_KEY : MIN_KEY)), Math.min(fit, Math.floor(space / TIGHT_KEY))));
  // Đủ chỗ cho mọi phím thì không có nút dời; không đủ thì đàn nhường chỗ cho hai nút
  const width = countIn(room) === whites.length ? room : Math.max(0, room - SHIFT_ROOM);
  const visible = countIn(width);
  const maxStart = whites.length - visible;
  const [wanted, setWanted] = useState(() => Math.max(0, whites.indexOf(60)));
  const start = Math.min(wanted, maxStart);
  const from = whites[start];
  const to = whites[start + visible - 1];

  // Nốt cần bấm nằm ngoài đoạn đang hiện thì tự dời tới
  const focus = marks && [...marks.keys()].sort((a, b) => a - b);
  const focusLow = focus?.[0];
  const focusHigh = focus?.at(-1);
  useEffect(() => {
    if (focusLow === undefined || focusHigh === undefined) return;
    if (focusLow >= from && focusHigh <= to) return;
    const lowIndex = whites.filter((midi) => midi <= focusLow).length - 1;
    const highIndex = whites.findIndex((midi) => midi >= focusHigh);
    setWanted(Math.max(0, Math.min(maxStart, Math.round((lowIndex + highIndex) / 2 - visible / 2))));
  }, [focusLow, focusHigh, from, to, whites, visible, maxStart]);

  const keyAt = (x: number, y: number) => {
    const key = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-midi]');
    return key && ref.current?.contains(key) ? Number(key.dataset.midi) : null;
  };
  const lift = (pointerId: number) => {
    const midi = pointers.current.get(pointerId);
    if (midi === undefined) return;
    pointers.current.delete(pointerId);
    if (![...pointers.current.values()].includes(midi)) release(midi);
  };
  useEffect(() => {
    const held = pointers.current;
    return () => held.forEach((midi) => release(midi));
  }, []);

  const unit = 100 / visible;
  const shown = whites.slice(start, start + visible);
  const blacks = shown.flatMap((midi, i) => (isBlack(midi + 1) && midi + 1 <= high && i < visible - 1 ? [{ midi: midi + 1, left: (i + 1) * unit }] : []));
  const height = wantedHeight ?? (compact ? 96 : Math.max(118, Math.min(164, (width / visible) * 4)));
  const px = width / visible;
  const spot = (midi: number) => (isBlack(midi) ? whites.indexOf(midi - 1) + 1 - start : whites.indexOf(midi) + 0.5 - start) * px;
  const geometry: KeyGeometry = {
    unit: px,
    width,
    height,
    x: (midi) => {
      const at = spot(midi);
      return at > 0 && at < width ? at : null;
    },
    spot,
  };

  return (
    <div ref={frame} className="flex items-stretch gap-1.5">
      {maxStart > 0 && <ShiftButton label="Dời xuống thấp" icon={ChevronLeft} disabled={start === 0} onClick={() => setWanted(Math.max(0, start - 7))} />}
      <div className="min-w-0 flex-1">
        {room > 0 && above?.(geometry)}
        <div
          ref={ref}
          role="group"
          aria-label={label}
          className="relative touch-none select-none"
          style={{ height }}
          onPointerDown={(event) => {
            const midi = keyAt(event.clientX, event.clientY);
            if (midi === null || event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            pointers.current.set(event.pointerId, midi);
            press(midi, 'screen', 0.75, event.timeStamp);
          }}
          onPointerMove={(event) => {
            const current = pointers.current.get(event.pointerId);
            if (current === undefined) return;
            const midi = keyAt(event.clientX, event.clientY);
            if (midi === null || midi === current) return;
            lift(event.pointerId);
            pointers.current.set(event.pointerId, midi);
            press(midi, 'screen', 0.65, event.timeStamp);
          }}
          onPointerUp={(event) => lift(event.pointerId)}
          onPointerCancel={(event) => lift(event.pointerId)}
          onContextMenu={(event) => event.preventDefault()}
        >
          {shown.map((midi, i) => {
            const mark = marks?.get(midi);
            const tone = mark?.state === 'bad' ? 'bg-rose-300' : mark?.state === 'ok' ? 'bg-emerald-200 dark:bg-emerald-300' : pressed.has(midi) ? 'bg-amber-200' : mark ? WHITE_MARK[mark.hand ?? 'rh'] : 'bg-white dark:bg-slate-200';
            return (
              <div
                key={midi}
                data-midi={midi}
                className={`absolute inset-y-0 flex cursor-pointer flex-col items-center justify-end gap-1 rounded-b-lg border border-slate-300 pb-1.5 text-slate-500 dark:border-slate-500 ${tone}`}
                style={{ left: `${i * unit}%`, width: `${unit}%` }}
              >
                {mark?.finger ? <Finger mark={mark} /> : computerKeys && !compact ? <span className="text-[10px] font-medium text-slate-400">{codeOf.get(midi)}</span> : null}
                {midi === 60 && !compact && <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" title="Đô giữa" />}
                {labelOf ? (
                  <span className="text-[11px] leading-none font-semibold text-slate-700">{labelOf(midi)}</span>
                ) : (keyLabels || compact) && (
                  <span className={`text-[11px] leading-none ${midi === 60 ? 'font-bold text-indigo-700' : 'font-medium'}`}>
                    {keyLabel(midi, noteNames)}
                    {midi % 12 === 0 && Math.floor(midi / 12) - 1}
                  </span>
                )}
              </div>
            );
          })}
          {blacks.map(({ midi, left }) => {
            const mark = marks?.get(midi);
            const tone = mark?.state === 'bad' ? 'bg-rose-500' : mark?.state === 'ok' ? 'bg-emerald-500' : pressed.has(midi) ? 'bg-amber-400' : mark ? BLACK_MARK[mark.hand ?? 'rh'] : 'bg-slate-900';
            return (
              <div
                key={midi}
                data-midi={midi}
                className={`absolute top-0 z-10 flex h-[62%] -translate-x-1/2 cursor-pointer flex-col items-center justify-end rounded-b-md border border-slate-900 pb-1.5 ${tone}`}
                style={{ left: `${left}%`, width: `${unit * 0.62}%` }}
              >
                {mark?.finger ? <Finger mark={mark} /> : computerKeys && !compact ? <span className="text-[10px] font-medium text-slate-300">{codeOf.get(midi)}</span> : null}
              </div>
            );
          })}
          {overlay && room > 0 && <div className="pointer-events-none absolute inset-x-0 top-0 z-20">{overlay(geometry)}</div>}
        </div>
        {room > 0 && below?.(geometry)}
      </div>
      {maxStart > 0 && <ShiftButton label="Dời lên cao" icon={ChevronRight} disabled={start === maxStart} onClick={() => setWanted(Math.min(maxStart, start + 7))} />}
    </div>
  );
}

function Finger({ mark }: { mark: KeyMark }) {
  return <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-white ${DOT[mark.hand ?? 'rh']}`}>{mark.finger}</span>;
}

function ShiftButton({ label, icon: Icon, disabled, onClick }: { label: string; icon: typeof ChevronLeft; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="w-9 shrink-0 rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      <Icon className="mx-auto h-5 w-5" aria-hidden />
    </button>
  );
}
