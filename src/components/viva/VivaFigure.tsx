import { useRef } from 'react';
import { Maximize2, X } from 'lucide-react';
import front from '../../assets/viva/front.webp';
import iso from '../../assets/viva/iso.webp';
import load from '../../assets/viva/load.webp';
import plan from '../../assets/viva/plan.webp';
import shaft1 from '../../assets/viva/shaft1.webp';
import shaft2 from '../../assets/viva/shaft2.webp';
import shaft3 from '../../assets/viva/shaft3.webp';
import type { VivaCrop, VivaSheet } from '../../types/viva';
import { BUTTON } from '../layout/ui';

/** Hệ tọa độ của từng ảnh, `view` và `marks` trong viva.json dùng các kích thước này */
const SHEETS: Record<VivaSheet, { src: string; w: number; h: number; name: string }> = {
  plan: { src: plan, w: 2016, h: 1488, name: 'Hình chiếu bằng của hộp giảm tốc' },
  front: { src: front, w: 1960, h: 1240, name: 'Hình chiếu đứng của hộp giảm tốc' },
  iso: { src: iso, w: 420, h: 675, name: 'Hình 3D cụm xe nâng' },
  load: { src: load, w: 779, h: 886, name: 'Sơ đồ lực tác dụng lên xe nâng' },
  shaft1: { src: shaft1, w: 1385, h: 1489, name: 'Biểu đồ mô-men trục I' },
  shaft2: { src: shaft2, w: 1385, h: 1550, name: 'Biểu đồ mô-men trục II' },
  shaft3: { src: shaft3, w: 1385, h: 2078, name: 'Biểu đồ mô-men trục III' },
};

/** Chữ A, B, C nối khung trên hình với con số bên dưới */
export function MarkBadge({ index }: { index: number }) {
  return (
    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-700 text-sm font-bold text-white">
      {String.fromCharCode(65 + index)}
    </span>
  );
}

interface DrawingProps {
  crop: VivaCrop;
  view: number[];
  showMarks: boolean;
  badges: boolean;
  covered: boolean;
}

function Drawing({ crop, view, showMarks, badges, covered }: DrawingProps) {
  const sheet = SHEETS[crop.sheet];
  const [x, y, w, h] = view;
  return (
    <div className="relative w-full overflow-hidden" style={{ aspectRatio: `${w} / ${h}` }}>
      <img
        src={sheet.src}
        alt={sheet.name}
        draggable={false}
        className="absolute max-w-none dark:hue-rotate-180 dark:invert"
        style={{
          width: `${(sheet.w / w) * 100}%`,
          height: `${(sheet.h / h) * 100}%`,
          left: `${(-x / w) * 100}%`,
          top: `${(-y / h) * 100}%`,
        }}
      />
      {showMarks && (
        <svg
          viewBox={view.join(' ')}
          className="absolute inset-0 h-full w-full fill-orange-500/15 stroke-orange-600 dark:stroke-orange-400"
          strokeWidth={2.5}
          aria-hidden
        >
          {crop.marks.map(([mx, my, mw, mh, round]) => (
            <rect
              key={`${mx}-${my}`}
              x={mx}
              y={my}
              width={mw}
              height={mh}
              rx={round ? mw / 2 : Math.min(mw, mh, 40) / 5}
              ry={round ? mh / 2 : undefined}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      )}
      {covered &&
        crop.covers?.map(([cx, cy, cw, ch]) => (
          <span
            key={`${cx}-${cy}`}
            className="absolute rounded-sm bg-slate-400 dark:bg-slate-500"
            style={{
              left: `${((cx - x) / w) * 100}%`,
              top: `${((cy - y) / h) * 100}%`,
              width: `${(cw / w) * 100}%`,
              height: `${(ch / h) * 100}%`,
            }}
          />
        ))}
      {badges &&
        crop.marks.length > 1 &&
        crop.marks.map(([mx, my], i) => (
          <span
            key={`${mx}-${my}`}
            className="absolute -translate-x-full"
            style={{
              left: `max(1.75rem, calc(${((mx - x) / w) * 100}% - 0.25rem))`,
              top: `max(0.25rem, ${((my - y) / h) * 100}%)`,
            }}
          >
            <MarkBadge index={i} />
          </span>
        ))}
    </div>
  );
}

interface VivaFigureProps {
  crop: VivaCrop;
  showMarks?: boolean;
  /** Ghi chữ A, B, C ở từng khung */
  badges?: boolean;
  /** Che các con số in trên bản vẽ */
  covered?: boolean;
}

/** Hình cắt từ bản vẽ hoặc thuyết minh, bấm để xem cả tờ. */
export function VivaFigure({ crop, showMarks = true, badges = false, covered = false }: VivaFigureProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sheet = SHEETS[crop.sheet];
  const [x, y, w, h] = crop.view;

  const open = () => {
    dialogRef.current?.showModal();
    const box = scrollRef.current;
    if (!box) return;
    // Đưa chỗ đang hỏi vào giữa màn hình
    box.scrollLeft = ((x + w / 2) / sheet.w) * box.scrollWidth - box.clientWidth / 2;
    box.scrollTop = ((y + h / 2) / sheet.h) * box.scrollHeight - box.clientHeight / 2;
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={`Phóng to: ${sheet.name}`}
        className="relative mx-auto block w-full overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-black"
        style={{ maxWidth: `${(24 * w) / h}rem` }}
      >
        <Drawing crop={crop} view={crop.view} showMarks={showMarks} badges={badges} covered={covered} />
        <span className="absolute bottom-2 right-2 rounded-lg bg-white/90 p-1.5 text-slate-700 shadow-sm dark:bg-slate-900/90 dark:text-slate-200">
          <Maximize2 className="h-4 w-4" aria-hidden />
        </span>
      </button>

      <dialog
        ref={dialogRef}
        aria-label={sheet.name}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-white p-0 text-slate-900 dark:bg-black dark:text-slate-100"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-2 dark:border-slate-800">
            <p className="font-medium">{sheet.name}</p>
            <button type="button" onClick={() => dialogRef.current?.close()} className={BUTTON}>
              <X className="h-4 w-4" aria-hidden /> Đóng
            </button>
          </div>
          <div ref={scrollRef} className="flex-1 overflow-auto">
            <div className="mx-auto" style={{ width: sheet.w > 1500 ? 'max(100%, 1300px)' : 'min(100%, 900px)' }}>
              <Drawing crop={crop} view={[0, 0, sheet.w, sheet.h]} showMarks={showMarks} badges={badges} covered={covered} />
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
