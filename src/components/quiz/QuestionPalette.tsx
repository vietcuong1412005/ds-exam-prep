export type PaletteStatus = 'none' | 'answered' | 'correct' | 'wrong';

const STATUS_CLASS: Record<PaletteStatus, string> = {
  none: 'border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-line dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400',
  answered:
    'border-ink bg-ink text-white dark:text-black',
  correct:
    'border-brand bg-brand-tint text-brand-tint-ink',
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
              index === currentIndex ? 'ring-2 ring-ink ring-offset-2 dark:ring-offset-black' : ''
            }`}
          >
            {item.number}
          </button>
        ))}
      </div>
    </div>
  );
}
