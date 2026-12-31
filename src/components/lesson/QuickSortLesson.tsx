import { useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Circle, RotateCcw, Shuffle } from 'lucide-react';
import { quickSortLevels, swapped, tracePartition } from '../../utils/quickSort';
import { BUTTON, BUTTON_PRIMARY, CARD, Segmented } from '../layout/ui';
import { Bars } from './Bars';

type Part = 'picture' | 'guess' | 'break' | 'recall';
const PARTS: { value: Part; label: string }[] = [
  { value: 'picture', label: 'Hình dung' },
  { value: 'guess', label: 'Tự đoán' },
  { value: 'break', label: 'Phá thử' },
  { value: 'recall', label: 'Chốt lại' },
];

function Say({ children }: { children: React.ReactNode }) {
  return <p aria-live="polite" className="min-h-14 max-w-prose leading-relaxed">{children}</p>;
}

// 1. Hình dung: xếp hàng theo chiều cao
const HEIGHTS = [165, 158, 180, 150, 172];

function Picture() {
  const [line, setLine] = useState(HEIGHTS);
  const [pivot, setPivot] = useState<number>();
  const [answer, setAnswer] = useState<number>();

  const pick = (index: number) => {
    const chosen = line[index];
    if (pivot !== undefined) return setAnswer(chosen);
    setPivot(chosen);
    setLine([...line.filter((h) => h < chosen), chosen, ...line.filter((h) => h > chosen)]);
  };

  return (
    <div className="space-y-5">
      <Say>
        {pivot === undefined
          ? 'Năm bạn cần xếp hàng từ thấp đến cao. Bấm chọn một bạn làm mốc.'
          : answer === undefined
            ? `Ai thấp hơn ${pivot} sang trái, ai cao hơn sang phải. Giờ bạn nào chắc chắn không phải đổi chỗ nữa? Bấm vào bạn đó.`
            : answer === pivot
              ? `Đúng, là mốc ${pivot}. Bên trái đều thấp hơn, bên phải đều cao hơn, nên đây là chỗ cuối cùng của nó. Làm lại y hệt với từng bên là xong cả hàng. Đó chính là Quick Sort.`
              : `Chưa chắc. ${answer} mới chỉ đứng đúng bên, còn trong bên đó chưa ai xếp lại. Thử bạn khác.`}
      </Say>
      <Bars array={line} min={145} max={180} pivot={pivot} onPick={pick} label="Hàng người" />
      {pivot !== undefined && (
        <button
          type="button"
          onClick={() => {
            setLine(HEIGHTS);
            setPivot(undefined);
            setAnswer(undefined);
          }}
          className={BUTTON}
        >
          <RotateCcw className="h-4 w-4" /> Chọn mốc khác
        </button>
      )}
    </div>
  );
}

// 2. Tự đoán: chạy tay một lần Partition
const FIRST_ARRAY = [5, 2, 8, 1, 9, 4, 3];

function randomArray(): number[] {
  const values = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let k = values.length - 1; k > 0; k--) {
    const r = Math.floor(Math.random() * (k + 1));
    [values[k], values[r]] = [values[r], values[k]];
  }
  const array = values.slice(0, 7);
  // Mốc ở khoảng giữa thì hai bên đều có số để đoán
  const middle = [...array].sort((a, b) => a - b)[3];
  return swapped(array, 0, array.indexOf(middle));
}

function Guess() {
  const [input, setInput] = useState(FIRST_ARRAY);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<'i' | 'j' | 'place' | 'done'>('i');
  const [note, setNote] = useState('');

  const { rounds, result, pivotIndex } = tracePartition(input);
  const pivot = input[0];
  const current = rounds[round];
  const last = rounds[round - 1];
  const array = phase === 'done' ? result : current.before;
  const markI = phase === 'i' ? last?.i : current.i;
  const markJ = phase === 'i' || phase === 'j' ? last?.j : current.j;
  const marks: Record<number, string> = {};
  if (phase !== 'done') {
    if (markI !== undefined) marks[markI] = 'i';
    if (markJ !== undefined) marks[markJ] = markJ === markI ? 'i, j' : 'j';
  }

  const start = (next: number[]) => {
    setInput(next);
    setRound(0);
    setPhase('i');
    setNote('');
  };

  const pick = (index: number) => {
    const value = array[index];
    if (phase === 'i') {
      if (index === current.i) {
        setPhase('j');
        setNote(`Đúng, i dừng ở ${value}.`);
      } else if (index === 0) setNote('Đó là mốc. i bắt đầu từ ô ngay sau mốc.');
      else if (last && index <= last.i) setNote('i đã đi qua ô này rồi, chỉ đi tiếp sang phải.');
      else if (index < current.i) setNote(`${value} nhỏ hơn ${pivot}, ở bên trái là đúng rồi nên i đi qua.`);
      else setNote(`i chưa tới được ${value}, vì có một ô gần hơn khiến nó phải dừng.`);
    } else if (phase === 'j') {
      if (index === current.j) {
        if (current.crossed) {
          setPhase('place');
          setNote('Đúng. Lần này i và j đã vượt qua nhau, nên không đổi nữa.');
        } else {
          setNote(`Đúng. Đổi ${array[current.i]} với ${value}, hai số về đúng bên.`);
          setRound(round + 1);
          setPhase('i');
        }
      } else if (last && index >= last.j) setNote('j đã đi qua ô này rồi, chỉ đi tiếp sang trái.');
      else if (index > current.j) setNote(`${value} lớn hơn ${pivot}, ở bên phải là đúng rồi nên j đi qua.`);
      else setNote(`j chưa tới được ${value}, vì có một ô gần hơn khiến nó phải dừng.`);
    } else if (phase === 'place') {
      if (index === current.j) {
        setPhase('done');
        setNote('');
      } else if (index === 0) setNote('Đó là mốc. Chọn ô mà mốc sẽ đổi chỗ với nó.');
      else if (value > pivot) setNote(`Nếu đổi với ${value} thì số lớn hơn mốc sẽ nhảy sang bên trái.`);
      else setNote(`Nếu đổi với ${value} thì vẫn còn số nhỏ hơn mốc nằm bên phải mốc.`);
    }
  };

  const ask = {
    i: `i đi từ trái sang, dừng ở số đầu tiên không nhỏ hơn ${pivot}. ${last ? 'Tiếp theo i' : 'i'} dừng ở đâu?`,
    j: `j đi từ phải sang, dừng ở số đầu tiên không lớn hơn ${pivot}. ${last ? 'Tiếp theo j' : 'j'} dừng ở đâu?`,
    place: 'Mốc đổi chỗ với ô nào để đứng giữa hai bên?',
    done: `Mốc ${pivot} đã đứng đúng chỗ, hàm trả về chỉ số ${pivotIndex}. Hai bên chưa chắc có thứ tự, Quick Sort sẽ làm tiếp với từng bên.`,
  }[phase];

  return (
    <div className="space-y-5">
      <div aria-live="polite" className="min-h-24 max-w-prose space-y-1 leading-relaxed">
        {note && <p className="text-slate-600 dark:text-slate-400">{note}</p>}
        <p className="font-medium">{ask}</p>
      </div>
      <Bars array={array} max={9} pivot={pivot} marks={marks} onPick={phase === 'done' ? undefined : pick} label="Dãy cần chia" />
      <div className="flex flex-wrap gap-2 pt-5">
        {phase === 'done' ? (
          <button type="button" onClick={() => start(randomArray())} className={BUTTON_PRIMARY}>
            <Shuffle className="h-4 w-4" /> Thử dãy khác
          </button>
        ) : (
          <button type="button" onClick={() => pick(phase === 'i' ? current.i : current.j)} className={BUTTON}>
            Chỉ cho tôi
          </button>
        )}
      </div>
    </div>
  );
}

// 3. Phá thử: vì sao có trường hợp O(n^2)
const SORTED = Array.from({ length: 15 }, (_, k) => k + 1);
const MIXED = [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15];
const first = () => 0;
const random = (length: number) => Math.floor(Math.random() * length);

function Levels({ title, run }: { title: string; run: ReturnType<typeof quickSortLevels> }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mb-3">
        <span className="block font-semibold">{title}</span>
        <span className="text-sm tabular-nums text-slate-600 dark:text-slate-400">
          {run.levels.length} tầng, {run.comparisons} lần so sánh
        </span>
      </figcaption>
      <div aria-hidden="true" className="space-y-1">
        {run.levels.map((segments, depth) => (
          <div key={depth} className="grid h-3 gap-px" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>
            {segments.flatMap((segment) =>
              Array.from({ length: segment.length }, (_, k) => segment.start + k).map((cell) => (
                <span
                  key={cell}
                  style={{ gridColumn: cell + 1, gridRow: 1 }}
                  className={`rounded-xs ${cell === segment.pivot ? 'bg-indigo-600 dark:bg-indigo-400' : 'bg-slate-300 dark:bg-slate-700'}`}
                />
              ))
            )}
          </div>
        ))}
      </div>
    </figure>
  );
}

function Break() {
  const [guess, setGuess] = useState<'fast' | 'slow'>();
  const [randomRun, setRandomRun] = useState<ReturnType<typeof quickSortLevels>>();

  if (!guess) {
    return (
      <div className="space-y-5">
        <Say>Đưa vào một dãy đã sắp xếp sẵn, luôn lấy phần tử đầu làm mốc. So với dãy trộn lẫn, Quick Sort chạy nhanh hơn hay chậm hơn?</Say>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setGuess('fast')} className={BUTTON}>Nhanh hơn</button>
          <button type="button" onClick={() => setGuess('slow')} className={BUTTON}>Chậm hơn</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Say>
        {guess === 'slow' ? 'Đúng, chậm hơn nhiều.' : 'Ngược lại, chậm hơn nhiều.'} Mỗi hàng dưới đây là một tầng chia, ô tím là mốc. Với dãy đã sắp xếp, mốc luôn là số nhỏ nhất nên mỗi lần chia chỉ bớt được đúng một số.
      </Say>
      <div className="grid max-w-lg grid-cols-2 gap-6">
        <Levels title="Dãy trộn lẫn" run={quickSortLevels(MIXED, first)} />
        <Levels title={randomRun ? 'Đã sắp xếp, mốc ngẫu nhiên' : 'Dãy đã sắp xếp'} run={randomRun ?? quickSortLevels(SORTED, first)} />
      </div>
      {randomRun && (
        <p className="max-w-prose leading-relaxed">
          Vẫn dãy đã sắp xếp đó, chỉ đổi cách chọn mốc. Bấm thêm vài lần: có lúc xui, nhưng rất hiếm khi tệ đến 105.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setRandomRun(quickSortLevels(SORTED, random))} className={BUTTON_PRIMARY}>
          <Shuffle className="h-4 w-4" /> {randomRun ? 'Chọn ngẫu nhiên lại' : 'Chọn mốc ngẫu nhiên'}
        </button>
        {randomRun && (
          <button type="button" onClick={() => setRandomRun(undefined)} className={BUTTON}>Về mốc đầu tiên</button>
        )}
      </div>
    </div>
  );
}

// 4. Chốt lại: tự nhớ rồi mới mở
const RECALL = [
  { ask: 'Sau một lần chia, điều gì chắc chắn đúng?', answer: 'Mốc đã ở đúng chỗ cuối cùng. Hai bên thì chưa chắc có thứ tự.' },
  { ask: 'Khi nào nhanh, khi nào chậm?', answer: 'Mốc chia đều hai bên: O(n log n). Mốc luôn nhỏ nhất hoặc lớn nhất: O(n²).' },
  { ask: 'Có ổn định không, có cần mảng phụ không?', answer: 'Không ổn định, vì đổi chỗ xa. Không cần mảng phụ, vì đổi ngay trong mảng.' },
];

function Recall() {
  return (
    <div className="space-y-5">
      <Say>Tự trả lời trong đầu trước, rồi bấm để kiểm tra. Nhớ được cả ba là đủ cho phần lớn câu hỏi về Quick Sort.</Say>
      <div className="max-w-prose divide-y divide-slate-200 dark:divide-slate-800">
        {RECALL.map((item) => (
          <details key={item.ask} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-3 font-medium [&::-webkit-details-marker]:hidden">
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-90" />
              {item.ask}
            </summary>
            <p className="pb-4 pl-7 leading-relaxed">{item.answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

interface QuickSortLessonProps {
  isMastered: boolean;
  onToggleMastered: () => void;
}

/** Bài học tương tác cho Quick Sort: hình dung, tự đoán, phá thử, chốt lại. */
export function QuickSortLesson({ isMastered, onToggleMastered }: QuickSortLessonProps) {
  const [part, setPart] = useState<Part>('picture');
  const position = PARTS.findIndex((p) => p.value === part);
  const previous = PARTS[position - 1];
  const next = PARTS[position + 1];

  return (
    <article className={`${CARD} space-y-6 p-5 sm:p-7`}>
      <h2 className="text-xl font-bold">Quick Sort</h2>
      <Segmented
        label="Phần của bài học"
        value={part}
        onChange={setPart}
        options={PARTS}
        className="w-full max-sm:grid max-sm:grid-cols-2 sm:w-auto"
      />
      {part === 'picture' && <Picture />}
      {part === 'guess' && <Guess />}
      {part === 'break' && <Break />}
      {part === 'recall' && <Recall />}
      <div className="flex justify-between gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
        {previous ? (
          <button type="button" onClick={() => setPart(previous.value)} className={BUTTON}>
            <ChevronLeft className="h-4 w-4" /> {previous.label}
          </button>
        ) : <span />}
        {next ? (
          <button type="button" onClick={() => setPart(next.value)} className={BUTTON}>
            {next.label} <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleMastered}
            aria-pressed={isMastered}
            className={`${BUTTON} ${isMastered ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
          >
            {isMastered ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
            {isMastered ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
          </button>
        )}
      </div>
    </article>
  );
}
