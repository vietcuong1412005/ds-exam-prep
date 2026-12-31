import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY, FIELD } from '../layout/ui';

interface StepControlsProps {
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  onPrev: () => void;
  onNext: () => void;
  onTogglePlay: () => void;
  onReset: () => void;
  onSeek: (step: number) => void;
  speedMs: number;
  onSpeedChange: (ms: number) => void;
}

export function StepControls({
  currentStep,
  totalSteps,
  isPlaying,
  onPrev,
  onNext,
  onTogglePlay,
  onReset,
  onSeek,
  speedMs,
  onSpeedChange,
}: StepControlsProps) {
  const maxIdx = Math.max(0, totalSteps - 1);

  return (
    <div className="space-y-3 border-t border-slate-200 p-4 dark:border-slate-800 sm:px-6">
      <div className="flex items-center gap-4">
        <input
          type="range"
          min={0}
          max={maxIdx}
          value={currentStep}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="h-6 min-w-0 flex-1 cursor-pointer accent-indigo-600 dark:accent-indigo-400"
          aria-label="Thanh tiến trình bước mô phỏng"
        />
        <span className="whitespace-nowrap text-sm tabular-nums">
          Bước {totalSteps > 0 ? currentStep + 1 : 0}/{totalSteps}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onTogglePlay} disabled={totalSteps <= 1} className={BUTTON_PRIMARY}>
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {isPlaying ? 'Dừng' : 'Chạy'}
        </button>
        <button type="button" onClick={onPrev} disabled={currentStep <= 0} className={BUTTON}>
          <SkipBack className="h-4 w-4" /> Lùi
        </button>
        <button type="button" onClick={onNext} disabled={currentStep >= maxIdx} className={BUTTON}>
          Tiếp <SkipForward className="h-4 w-4" />
        </button>
        <button type="button" onClick={onReset} disabled={currentStep === 0} className={BUTTON}>
          <RotateCcw className="h-4 w-4" /> Về đầu
        </button>
        <select
          aria-label="Tốc độ chạy"
          value={speedMs}
          onChange={(e) => onSpeedChange(Number(e.target.value))}
          className={`${FIELD} sm:ml-auto`}
        >
          <option value={1400}>Chậm</option>
          <option value={850}>Vừa</option>
          <option value={450}>Nhanh</option>
        </select>
      </div>
    </div>
  );
}
