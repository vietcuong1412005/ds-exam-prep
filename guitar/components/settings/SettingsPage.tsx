import { useRef, useState, type ReactNode } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY, CARD, Segmented } from '../../../src/components/layout/ui';
import type { Theme } from '../../../src/hooks/useTheme';
import { soundShape } from '../../lib/audio';
import { allTasks, lessons } from '../../lib/course';
import { exportData, readBackup, resetAll, settingsStore, updateSettings, useStore, type Backup } from '../../lib/storage';
import { AccentPicker } from '../../../src/components/layout/AccentPicker';
import { voicing } from '../../lib/theory.js';

export function SettingsPage({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const settings = useStore(settingsStore);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Cài đặt Guitar</h1>

      <div className={`${CARD} mt-6 divide-y divide-slate-100 px-5 dark:divide-slate-800`}>
        <button type="button" role="switch" aria-checked={theme === 'dark'} onClick={onToggleTheme} className="flex min-h-16 w-full items-center gap-4 py-3 text-left">
          <span className="flex-1 font-medium">Chế độ tối</span>
          <span className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition ${theme === 'dark' ? 'justify-end bg-brand' : 'justify-start bg-slate-300 dark:bg-slate-700'}`}>
            <span className="h-6 w-6 rounded-full bg-white shadow-sm" />
          </span>
        </button>
        <AccentPicker />
        <Row label="Nhãn trên cần đàn">
          <Segmented
            label="Nhãn trên cần đàn"
            value={settings.label}
            options={[
              { value: 'degree', label: 'Bậc 1 3 5' },
              { value: 'note', label: 'Nốt C E G' },
            ]}
            onChange={(label) => updateSettings({ label })}
          />
        </Row>
        <Row label="Âm lượng">
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.volume}
            aria-label="Âm lượng"
            onChange={(event) => updateSettings({ volume: Number(event.target.value) })}
            onPointerUp={() => soundShape(voicing('G'))}
            className="w-40 accent-brand-line"
          />
        </Row>
      </div>

      <BackupSection />

      <h2 className="mt-8 text-lg font-semibold">Nguồn và giấy phép</h2>
      <div className={`${CARD} mt-3 space-y-3 p-5 text-sm text-slate-700 dark:text-slate-300`}>
        <p>
          Hòa âm soạn theo <Out to="https://viva.pressbooks.pub/openmusictheory/">Open Music Theory</Out>, giấy phép <Out to="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Out>. Bài học, sổ tay và câu hỏi tiếng Việt ở đây đã được viết lại, rút gọn và dùng cùng giấy phép đó.
        </p>
        <p>
          30 mẫu rải lấy từ 120 bài tay phải của Giuliani, Op. 1a, nốt theo bản TAB của Wilson Adkison trên <Out to="https://www.classtab.org/giuliani_op001a.txt">classtab.org</Out>. Ngón tay do trang ghi theo quy tắc chung. Mẫu bossa do trang soạn.
        </p>
        <p>Sách của Giuliani, Carcassi và Sor thuộc phạm vi công cộng, có trên IMSLP.</p>
        <p>Video trên YouTube và bài của JustinGuitar, musictheory.net thuộc về tác giả. Trang này chỉ nhúng và dẫn link.</p>
        <p>Tên bài hát chỉ dùng làm ví dụ về vòng hợp âm.</p>
        <p>
          Khóa Sol lấy từ phông <Out to="https://github.com/steinbergmedia/bravura">Bravura</Out> của Steinberg, giấy phép SIL OFL 1.1.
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
    link.download = `guitar-tien-do-${new Date().toLocaleDateString('sv-SE')}.json`;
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
        <p className="text-sm text-slate-600 dark:text-slate-400">Tiến độ, BPM và ghi chú chỉ lưu trong trình duyệt này. Xuất ra file để chuyển sang máy khác.</p>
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
            text={`File có ${backup.lessonCount}/${lessons.length} bài và ${backup.taskCount}/${allTasks.length} việc tập đã xong${savedAt && !Number.isNaN(savedAt.getTime()) ? `, lưu ngày ${savedAt.toLocaleDateString('vi-VN')}` : ''}. Nhập vào sẽ thay tiến độ guitar hiện tại.`}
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
            text="Xóa toàn bộ tiến độ, BPM, ghi chú và điểm của phần Guitar trên trình duyệt này? Các môn khác không bị ảnh hưởng."
            action="Xóa tiến độ guitar"
            onConfirm={() => {
              resetAll();
              setErasing(false);
              setMessage({ text: 'Đã xóa tiến độ guitar.' });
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

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <span className="font-medium">{label}</span>
      {children}
    </div>
  );
}

function Out({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a href={to} target="_blank" rel="noreferrer" className="font-medium text-brand-line hover:underline">
      {children}
    </a>
  );
}
