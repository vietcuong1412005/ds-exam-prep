import type { ReactNode } from 'react';
import { Usb } from 'lucide-react';
import { connectMidi, useComputerKeyboard, useMidi } from '../../lib/input';
import { settingsStore, updateSettings, useStore } from '../../lib/storage';
import { Keyboard, type KeyGeometry, type KeyMark } from './Keyboard';

interface PianoDockProps {
  marks?: ReadonlyMap<number, KeyMark>;
  low?: number;
  high?: number;
  /** Hình vẽ ngay trên phím, như nốt rơi */
  above?: (geometry: KeyGeometry) => ReactNode;
  /** Dòng nhắc nằm ngay trên phím, luôn nhìn thấy khi bản nhạc dài */
  children?: ReactNode;
}

/** Đàn ảo dính ở cuối màn hình, dùng chung cho thị tấu, luyện ngón và đàn tự do */
export function PianoDock({ marks, low, high, above, children }: PianoDockProps) {
  useComputerKeyboard();
  const { keyLabels, computerKeys } = useStore(settingsStore);

  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-slate-200 bg-slate-50/95 px-4 pt-3 pb-3 backdrop-blur-md sm:-mx-6 sm:px-6 dark:border-slate-800 dark:bg-slate-950/95">
      {children && (
        <div className="mb-2 flex min-h-10 items-center justify-between gap-x-4 text-sm" aria-live="polite">
          {children}
        </div>
      )}
      <Keyboard marks={marks} low={low} high={high} above={above} />
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
        <Toggle label="Tên nốt" checked={keyLabels} onChange={(value) => updateSettings({ keyLabels: value })} />
        <span className="hidden sm:block">
          <Toggle label="Phím máy tính" checked={computerKeys} onChange={(value) => updateSettings({ computerKeys: value })} />
        </span>
        <MidiStatusText />
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="inline-flex min-h-9 cursor-pointer items-center gap-2">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 accent-indigo-600" />
      {label}
    </label>
  );
}

export function MidiStatusText() {
  const { status, devices } = useMidi();
  if (status === 'connected')
    return (
      <span className="ml-auto inline-flex min-h-9 items-center gap-2 font-medium text-emerald-700 dark:text-emerald-400">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        {devices.join(', ')}
      </span>
    );
  if (status === 'unsupported') return <span className="ml-auto hidden min-h-9 items-center sm:inline-flex">Trình duyệt này không hỗ trợ đàn MIDI</span>;
  if (status === 'waiting') return <span className="ml-auto inline-flex min-h-9 items-center">Chưa thấy đàn MIDI, hãy cắm cáp USB và bật đàn</span>;
  return (
    <button
      type="button"
      onClick={() => void connectMidi()}
      disabled={status === 'asking'}
      className="ml-auto inline-flex min-h-9 items-center gap-2 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
    >
      <Usb className="h-4 w-4" aria-hidden />
      {status === 'denied' ? 'Chưa được phép dùng MIDI, thử lại' : status === 'asking' ? 'Đang chờ cho phép' : 'Kết nối đàn MIDI'}
    </button>
  );
}
