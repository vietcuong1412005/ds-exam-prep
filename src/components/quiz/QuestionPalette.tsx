export type PaletteStatus = 'none' | 'answered' | 'correct' | 'wrong';

const STATUS_CLASS: Record<PaletteStatus, string> = {
  none: 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400',
  answered:
    'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-300',
  correct:
    'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-300',
  wrong: 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300',
};
const STATUS_LABEL: Record<PaletteStatus, string> = { none: '', answered: ', đã chọn', correct: ', đúng', wrong: ', sai' };

interface QuestionPaletteProps {
  items: { id: string; number: number; status: PaletteStatus }[];
  currentIndex: number;
  onSelect: (index: number) => void;
}

export function QuestionPalette({ items, currentIndex, onSelect }: QuestionPaletteProps) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">Chọn câu</h3>
      <div className="grid max-h-80 grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1.5 overflow-y-auto p-1 lg:max-h-[calc(100vh-12rem)]">
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(index)}
            aria-label={`Câu ${item.number}${STATUS_LABEL[item.status]}`}
            aria-current={index === currentIndex ? 'true' : undefined}
            className={`h-9 rounded-lg border text-sm font-medium tabular-nums transition ${STATUS_CLASS[item.status]} ${
              index === currentIndex ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900' : ''
            }`}
          >
            {item.number}
          </button>
        ))}
      </div>
    </div>
  );
}
