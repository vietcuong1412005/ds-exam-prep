import { useEffect } from 'react';
import { Check } from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';

/** Mã màu của từng tông ở public/accents.css */
const ACCENTS = [
  { id: 'blue', label: 'Xanh dương' },
  { id: 'sky', label: 'Xanh da trời' },
  { id: 'navy', label: 'Xanh navy' },
  { id: 'teal', label: 'Xanh ngọc' },
  { id: 'green', label: 'Xanh lá' },
] as const;
type Accent = (typeof ACCENTS)[number]['id'];

/** Chọn màu chủ đạo, áp dụng ngay cho mọi môn */
export function AccentPicker() {
  const [accent, setAccent] = useLocalStorage<Accent>('study-hub-accent', 'blue');
  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  return (
    <fieldset className="py-4">
      <legend className="float-left mb-3 w-full font-medium">Màu chủ đạo</legend>
      <div className="clear-both grid grid-cols-5 gap-1">
        {ACCENTS.map(({ id, label }) => (
          <label key={id} className="flex cursor-pointer flex-col items-center gap-2 rounded-xl py-2 text-center text-sm hover:bg-slate-100 dark:hover:bg-slate-800">
            <input type="radio" name="accent" checked={accent === id} onChange={() => setAccent(id)} className="peer sr-only" />
            <span
              data-accent={id}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-on-brand ring-offset-2 ring-offset-white peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink dark:ring-offset-black"
            >
              {accent === id && <Check className="h-5 w-5" aria-hidden />}
            </span>
            <span className={accent === id ? 'font-semibold' : ''}>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
