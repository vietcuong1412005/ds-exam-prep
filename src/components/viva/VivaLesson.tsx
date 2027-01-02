import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { navigate } from '../../hooks/useRoute';
import type { VivaLesson as Lesson, VivaQuestion } from '../../types/viva';
import { BUTTON, BUTTON_PRIMARY, CARD, Segmented } from '../layout/ui';
import { SIMS } from './sims';
import { VivaChoice } from './VivaChoice';
import { MarkBadge, VivaFigure } from './VivaFigure';

type Part = 'see' | 'calc' | 'check';
/** Đoạn cuối địa chỉ của từng phần */
const PART_PATH: Record<Part, string> = { see: '', calc: '/tinh', check: '/tu-kiem-tra' };

interface VivaLessonProps {
  lesson: Lesson;
  /** Phần đang mở, lấy từ địa chỉ */
  part?: string;
  questions: VivaQuestion[];
  /** Tên bài kế tiếp, trống nếu đây là bài cuối */
  nextTitle?: string;
  onRate: (id: string, result: 'ok' | 'weak') => void;
  onDone: () => void;
  onNext: () => void;
  onExit: () => void;
}

/** Một bài: chạm thử trên hình, tính lại bằng số của đồ án, rồi trả lời vài câu. */
export function VivaLesson({ lesson, part: segment, questions, nextTitle, onRate, onDone, onNext, onExit }: VivaLessonProps) {
  const part = (Object.keys(PART_PATH) as Part[]).find((key) => PART_PATH[key] === `/${segment}`) ?? 'see';
  const [shown, setShown] = useState(1);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const lastLine = useRef<HTMLLIElement>(null);
  const Sim = lesson.sim && SIMS[lesson.sim];
  const question = questions[index];
  const correct = Object.values(results).filter(Boolean).length;

  useEffect(() => {
    if (shown > 1) lastLine.current?.scrollIntoView({ block: 'nearest' });
  }, [shown]);

  const open = (next: Part) => navigate(`q-a/bai/${lesson.id}${PART_PATH[next]}`);

  const nextQuestion = () => {
    if (index + 1 === questions.length) onDone();
    setIndex(index + 1);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <section className="space-y-4">
      <button type="button" onClick={onExit} className={BUTTON}>
        <ArrowLeft className="h-4 w-4" aria-hidden /> Các bài
      </button>

      <div className={`${CARD} space-y-5 p-4 sm:p-8`}>
        <h1 className="text-xl font-bold leading-snug sm:text-2xl">{lesson.question}</h1>

        <Segmented
          label="Phần của bài"
          value={part}
          onChange={open}
          options={[
            { value: 'see', label: 'Xem hình' },
            { value: 'calc', label: 'Tính' },
            { value: 'check', label: 'Tự kiểm tra' },
          ]}
          className="w-full"
        />

        {part === 'see' && (
          <>
            <p className="leading-relaxed">{lesson.tryIt}</p>
            <div className="space-y-4">
              {Sim && <Sim />}
              {lesson.figure && <VivaFigure crop={lesson.figure} badges />}
            </div>
            <ul className={lesson.figure ? 'space-y-3' : 'list-disc space-y-2 pl-5'}>
              {lesson.takeaways.map((text, i) => (
                <li key={text} className={lesson.figure ? 'flex gap-3 leading-relaxed' : 'leading-relaxed'}>
                  {lesson.figure && <MarkBadge index={i} />}
                  <span>{text}</span>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => open('calc')} className={BUTTON_PRIMARY}>
              Xem phép tính <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </>
        )}

        {part === 'calc' && (
          <>
            <ol className="space-y-3">
              {lesson.calc.slice(0, shown).map((line, i) => (
                <li
                  key={line.say}
                  ref={i === shown - 1 ? lastLine : undefined}
                  className="scroll-mb-28 space-y-1.5 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                >
                  <p className="leading-relaxed">{line.say}</p>
                  <p className="tabular-nums leading-relaxed text-slate-600 dark:text-slate-400">{line.math}</p>
                  <p className="text-lg font-bold tabular-nums">{line.result}</p>
                </li>
              ))}
            </ol>
            {shown < lesson.calc.length ? (
              <button type="button" onClick={() => setShown(shown + 1)} className={BUTTON_PRIMARY}>
                Bước {shown + 1}/{lesson.calc.length}
              </button>
            ) : (
              <>
                <p className="text-slate-600 dark:text-slate-400">Trong thuyết minh: {lesson.source}</p>
                <button type="button" onClick={() => open('check')} className={BUTTON_PRIMARY}>
                  Tự kiểm tra <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </>
            )}
          </>
        )}

        {part === 'check' &&
          (question ? (
            <>
              <p className="font-medium tabular-nums">
                Câu {index + 1}/{questions.length}
              </p>
              <VivaChoice
                key={question.id}
                question={question}
                onResult={(ok) => {
                  setResults((prev) => ({ ...prev, [question.id]: ok }));
                  onRate(question.id, ok ? 'ok' : 'weak');
                }}
              />
              {results[question.id] !== undefined && (
                <div className="sm:pl-13">
                  <button type="button" onClick={nextQuestion} className={BUTTON_PRIMARY}>
                    {index + 1 < questions.length ? 'Câu tiếp' : 'Xong bài'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <p className="text-lg font-semibold">
                Xong bài, em trả lời đúng {correct}/{questions.length} câu.
              </p>
              <div className="flex flex-wrap gap-2">
                {nextTitle && (
                  <button type="button" onClick={onNext} className={`${BUTTON_PRIMARY} text-left`}>
                    Bài tiếp: {nextTitle} <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                  </button>
                )}
                {correct < questions.length && (
                  <button
                    type="button"
                    onClick={() => {
                      setIndex(0);
                      setResults({});
                    }}
                    className={BUTTON}
                  >
                    Làm lại câu hỏi
                  </button>
                )}
              </div>
            </div>
          ))}
      </div>
    </section>
  );
}
