import { useRef, useState, type ReactNode } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY, CARD, Segmented } from '../../../src/components/layout/ui';
import type { Theme } from '../../../src/hooks/useTheme';
import { noteOn, noteOff } from '../../lib/audio';
import { lessons } from '../../lib/course';
import { exportData, readBackup, resetAll, settingsStore, updateSettings, useStore, type Backup } from '../../lib/storage';
import { AccentPicker } from '../../../src/components/layout/AccentPicker';
import { MidiStatusText } from '../keyboard/PianoDock';

export function SettingsPage({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const settings = useStore(settingsStore);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Cài đặt Piano</h1>

      <div className={`${CARD} mt-6 divide-y divide-slate-100 px-5 dark:divide-slate-800`}>
        <Switch label="Chế độ tối" checked={theme === 'dark'} onChange={onToggleTheme} />
        <AccentPicker />
        <Row label="Cách gọi tên nốt">
          <Segmented
            label="Cách gọi tên nốt"
            value={settings.noteNames}
            options={[
              { value: 'letter', label: 'C D E' },
              { value: 'solfege', label: 'Đô Rê Mi' },
            ]}
            onChange={(noteNames) => updateSettings({ noteNames })}
          />
        </Row>
        <Switch label="Hiện tên nốt trên đàn ảo" checked={settings.keyLabels} onChange={(keyLabels) => updateSettings({ keyLabels })} />
        <Switch label="Hiện phím máy tính trên đàn ảo" checked={settings.computerKeys} onChange={(computerKeys) => updateSettings({ computerKeys })} />
        <Row label="Âm lượng">
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.volume}
            aria-label="Âm lượng"
            onChange={(event) => updateSettings({ volume: Number(event.target.value) })}
            onPointerUp={() => {
              noteOn(60);
              window.setTimeout(() => noteOff(60), 500);
            }}
            className="w-40 accent-brand-line"
          />
        </Row>
        <Row label="Bù trễ khi gõ tiết tấu" detail="Tăng lên nếu dùng loa hoặc tai nghe Bluetooth">
          <label className="inline-flex items-center gap-2 tabular-nums">
            <input
              type="range"
              min={-50}
              max={300}
              step={5}
              value={settings.latency}
              aria-label="Bù trễ, mili giây"
              onChange={(event) => updateSettings({ latency: Number(event.target.value) })}
              className="w-32 accent-brand-line"
            />
            <span className="w-16 text-right text-sm">{settings.latency} ms</span>
          </label>
        </Row>
      </div>

      <h2 className="mt-8 text-lg font-semibold">Đàn MIDI</h2>
      <div className={`${CARD} mt-3 divide-y divide-slate-100 px-5 dark:divide-slate-800`}>
        <div className="flex min-h-16 items-center gap-3 text-sm [&>*]:ml-0">
          <MidiStatusText />
        </div>
        <Switch label="Web phát tiếng khi bấm đàn MIDI" detail="Tắt nếu đàn của bạn tự phát tiếng" checked={settings.midiSound} onChange={(midiSound) => updateSettings({ midiSound })} />
      </div>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Chrome, Edge và Firefox hỗ trợ đàn MIDI qua cáp USB. Safari và mọi trình duyệt trên iPhone, iPad thì không.</p>

      <BackupSection />

      <h2 className="mt-8 text-lg font-semibold">Nguồn và giấy phép</h2>
      <div className={`${CARD} mt-3 space-y-3 p-5 text-sm text-slate-700 dark:text-slate-300`}>
        <p>
          Video: khóa học piano của{' '}
          <Out to="https://www.youtube.com/@hungmusiclive">Hùng Music</Out> trên YouTube. Trang này chỉ nhúng video, còn bài học và mô phỏng do trang tự soạn.
        </p>
        <p>
          Nhạc lý soạn theo <Out to="https://viva.pressbooks.pub/openmusictheory/">Open Music Theory</Out>, giấy phép{' '}
          <Out to="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Out>. Phần bài giảng và câu hỏi tiếng Việt ở đây đã được viết lại, rút gọn và dùng cùng giấy phép đó.
        </p>
        <p>Bài tập trích từ Ferdinand Beyer Op. 101 và Carl Czerny Op. 599, đều thuộc phạm vi công cộng.</p>
        <p>
          Ký hiệu nhạc lấy từ phông <Out to="https://github.com/steinbergmedia/bravura">Bravura</Out> của Steinberg, giấy phép SIL OFL 1.1.
        </p>
      </div>
    </div>
  );
}

function BackupSection() {
  const input = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [erasing, setErasing] = useState(false);

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `piano-tien-do-${new Date().toLocaleDateString('sv-SE')}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage({ text: 'Đã tải file sao lưu về máy.' });
  };
  const choose = async (file: File) => {
    setErasing(false);
    try {
      setBackup(readBackup(await file.text()));
      setMessage(null);
    } catch (error) {
      setBackup(null);
      setMessage({ text: (error as Error).message, error: true });
    }
  };
  const savedAt = backup && new Date(backup.exportedAt);

  return (
    <>
      <h2 className="mt-8 text-lg font-semibold">Sao lưu tiến độ</h2>
      <div className={`${CARD} mt-3 p-5`}>
        <p className="text-sm text-slate-600 dark:text-slate-400">Tiến độ chỉ lưu trong trình duyệt này. Xuất ra file để chuyển sang máy khác hoặc phòng khi xóa dữ liệu duyệt web.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className={BUTTON} onClick={download}>
            <Download className="h-4 w-4" aria-hidden />
            Xuất JSON
          </button>
          <button type="button" className={BUTTON} onClick={() => input.current?.click()}>
            <Upload className="h-4 w-4" aria-hidden />
            Nhập JSON
          </button>
          <button
            type="button"
            className={`${BUTTON} text-rose-700 dark:text-rose-400`}
            onClick={() => {
              setBackup(null);
              setMessage(null);
              setErasing(true);
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            Xóa tiến độ
          </button>
          <input
            ref={input}
            type="file"
            accept="application/json,.json"
            aria-label="Chọn file sao lưu"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void choose(file);
            }}
          />
        </div>

        {backup && (
          <Confirm
            text={`File có ${backup.doneCount}/${lessons.length} bài đã hoàn thành${savedAt && !Number.isNaN(savedAt.getTime()) ? `, lưu ngày ${savedAt.toLocaleDateString('vi-VN')}` : ''}. Nhập vào sẽ thay tiến độ piano hiện tại.`}
            action="Thay bằng file này"
            onConfirm={() => {
              backup.apply();
              setBackup(null);
              setMessage({ text: 'Đã nhập xong.' });
            }}
            onCancel={() => setBackup(null)}
          />
        )}
        {erasing && (
          <Confirm
            text="Xóa toàn bộ tiến độ, ghi chú và điểm của phần Piano trên trình duyệt này? Các môn khác không bị ảnh hưởng."
            action="Xóa tiến độ piano"
            onConfirm={() => {
              resetAll();
              setErasing(false);
              setMessage({ text: 'Đã xóa tiến độ piano.' });
            }}
            onCancel={() => setErasing(false)}
          />
        )}
        {message && (
          <p role="status" className={`mt-4 text-sm font-medium ${message.error ? 'text-rose-700 dark:text-rose-400' : 'text-brand-line'}`}>
            {message.text}
          </p>
        )}
      </div>
    </>
  );
}

function Confirm({ text, action, onConfirm, onCancel }: { text: string; action: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div role="alertdialog" aria-label={action} className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
      <p className="text-sm">{text}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" className={BUTTON_PRIMARY} onClick={onConfirm}>
          {action}
        </button>
        <button type="button" className={BUTTON} onClick={onCancel}>
          Thôi
        </button>
      </div>
    </div>
  );
}

function Row({ label, detail, children }: { label: string; detail?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <span>
        <span className="block font-medium">{label}</span>
        {detail && <span className="block text-sm text-slate-500 dark:text-slate-400">{detail}</span>}
      </span>
      {children}
    </div>
  );
}

function Switch({ label, detail, checked, onChange }: { label: string; detail?: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-16 w-full items-center gap-4 py-3 text-left">
      <span className="flex-1">
        <span className="block font-medium">{label}</span>
        {detail && <span className="block text-sm text-slate-500 dark:text-slate-400">{detail}</span>}
      </span>
      <span className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition ${checked ? 'justify-end bg-brand' : 'justify-start bg-slate-300 dark:bg-slate-700'}`}>
        <span className="h-6 w-6 rounded-full bg-white shadow-sm" />
      </span>
    </button>
  );
}

function Out({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a href={to} target="_blank" rel="noreferrer" className="font-medium text-brand-line hover:underline">
      {children}
    </a>
  );
}
