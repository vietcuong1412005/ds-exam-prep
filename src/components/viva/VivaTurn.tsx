import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { VivaPrompt } from '../../types/viva';
import { mentions } from '../../utils/vivaMatch';
import { BUTTON, BUTTON_PRIMARY, FIELD } from '../layout/ui';
import { VivaAnswer, VivaAsk } from './VivaAsk';

interface VivaTurnProps {
  prompt: VivaPrompt;
  /** Gọi khi có kết quả và mỗi lần sửa lại các ý */
  onResult: (complete: boolean) => void;
}

function remark(said: string, got: boolean[]): string {
  const count = got.filter(Boolean).length;
  if (count === got.length) return 'Được, em trả lời đủ ý.';
  if (!said) return 'Không sao, em xem câu trả lời rồi nói lại bằng lời của mình.';
  if (count === 0) return 'Thầy chưa nghe thấy ý nào thầy cần.';
  return `Em nói được ${count}/${got.length} ý.`;
}

/** Một lượt hỏi đáp: thầy hỏi, em trả lời, thầy chỉ ra ý còn thiếu. */
export function VivaTurn({ prompt, onResult }: VivaTurnProps) {
  const [draft, setDraft] = useState('');
  const [said, setSaid] = useState<string | null>(null);
  const [got, setGot] = useState<boolean[]>([]);
  const replyRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (said !== null) replyRef.current?.focus({ preventScroll: true });
  }, [said]);

  const update = (next: boolean[]) => {
    setGot(next);
    onResult(next.every(Boolean));
  };

  const reply = (text: string) => {
    setSaid(text);
    update(prompt.points.map((point) => text !== '' && mentions(text, point.keys)));
  };

  return (
    <div className="space-y-5">
      <VivaAsk prompt={prompt} answered={said !== null} />

      {said === null ? (
        <form
          className="space-y-3 sm:pl-13"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) reply(draft.trim());
          }}
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={4}
            aria-label="Câu trả lời của em"
            placeholder="Gõ, hoặc bấm micro trên bàn phím để nói"
            className={`${FIELD} w-full leading-relaxed sm:text-base`}
          />
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={!draft.trim()} className={BUTTON_PRIMARY}>
              Trả lời thầy
            </button>
            <button type="button" onClick={() => reply('')} className={BUTTON}>
              Em chưa biết
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-5 sm:pl-13">
          {said && (
            <p className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-brand-tint px-4 py-2.5 leading-relaxed text-brand-tint-ink">
              {said}
            </p>
          )}
          <p ref={replyRef} tabIndex={-1} className="font-semibold outline-none">
            {remark(said, got)}
          </p>
          <ul className="space-y-1" aria-label="Các ý thầy cần nghe, bấm để sửa">
            {prompt.points.map((point, i) => (
              <li key={point.text}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={got[i]}
                  onClick={() => update(got.map((v, k) => (k === i ? !v : v)))}
                  className="flex min-h-10 w-full items-start gap-3 rounded-lg py-2 text-left leading-relaxed"
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      got[i]
                        ? 'border-brand-line bg-brand-tint text-brand-tint-ink'
                        : 'border-slate-400 dark:border-slate-500'
                    }`}
                  >
                    {got[i] && <Check className="h-3.5 w-3.5" aria-hidden />}
                  </span>
                  {point.text}
                </button>
              </li>
            ))}
          </ul>
          <VivaAnswer prompt={prompt} />
        </div>
      )}
    </div>
  );
}
