import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';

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
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Playback Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={currentStep <= 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <SkipBack className="h-4 w-4" />
            <span>Prev Step</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={totalSteps <= 1}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{isPlaying ? 'Tạm dừng' : 'Tự chạy'}</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={currentStep >= maxIdx}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <span>Next Step</span>
            <SkipForward className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Speed & Step Counter */}
        <div className="flex items-center gap-3 text-xs">
          <label className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <span>Tốc độ:</span>
            <select
              value={speedMs}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value={1400}>Chậm (1.4s)</option>
              <option value={850}>Vừa (0.85s)</option>
              <option value={450}>Nhanh (0.45s)</option>
            </select>
          </label>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            Bước {totalSteps > 0 ? currentStep + 1 : 0} / {totalSteps}
          </span>
        </div>
      </div>

      {/* Scrub Slider */}
      {totalSteps > 1 && (
        <input
          type="range"
          min={0}
          max={maxIdx}
          value={currentStep}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer accent-indigo-600 dark:accent-indigo-400"
          aria-label="Thanh tiến trình bước mô phỏng"
        />
      )}
    </div>
  );
}
