import { useEffect, useRef } from 'react';
import { GraduationCap } from 'lucide-react';
import type { VivaPrompt } from '../../types/viva';
import { VivaEvidence } from './VivaEvidence';
import { VivaFigure } from './VivaFigure';
import { VivaSketch } from './VivaSketch';

/** Câu thầy hỏi kèm hình minh họa. */
export function VivaAsk({ prompt, answered }: { prompt: VivaPrompt; answered: boolean }) {
  const askRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    askRef.current?.focus({ preventScroll: true });
    askRef.current?.scrollIntoView({ block: 'center' });
  }, []);

  return (
    <>
      <div className="flex gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
          <GraduationCap className="h-5 w-5" aria-hidden />
        </span>
        <p ref={askRef} tabIndex={-1} className="pt-1.5 text-lg font-semibold leading-relaxed outline-none">
          <span className="sr-only">Thầy hỏi: </span>
          {prompt.ask}
        </p>
      </div>

      {prompt.figure && (
        <div className="sm:pl-13">
          {'sketch' in prompt.figure ? (
            <VivaSketch sketch={prompt.figure.sketch} />
          ) : (
            <VivaFigure crop={prompt.figure} showMarks={!prompt.figure.hideMarks || answered} />
          )}
        </div>
      )}
    </>
  );
}

/** Câu trả lời mẫu và số liệu, hiện sau khi trả lời. */
export function VivaAnswer({ prompt }: { prompt: VivaPrompt }) {
  return (
    <>
      <div className="rounded-xl bg-slate-100 p-4 dark:bg-slate-800/70">
        <h3 className="mb-1 font-semibold">Nên trả lời</h3>
        <p className="leading-relaxed">{prompt.answer}</p>
      </div>
      {prompt.data && <VivaEvidence data={prompt.data} />}
    </>
  );
}
