import { useMemo } from 'react';
import { Play, Square } from 'lucide-react';
import type { Example } from '../../types';
import { useScorePlayer } from '../practice/useScorePlayer';
import { Score, type NoteState } from './Score';

/** Ví dụ nhạc trong bài giảng, có nút nghe và tô sáng nốt đang vang */
export function ExampleScore({ example, silent = false }: { example: Example; silent?: boolean }) {
  const { playing, event, play, stop } = useScorePlayer(example);
  const states = useMemo(() => new Map<string, NoteState>(event?.notes.flatMap((note) => note.ids.map((id) => [id, 'now' as const]))), [event]);

  return (
    <figure className="rounded-xl border border-slate-200 bg-white px-3 py-4 sm:px-4 dark:border-slate-800 dark:bg-slate-900">
      <Score score={example} states={states} label={example.caption ?? 'Ví dụ trên khuông nhạc'} />
      {!silent && (
        <figcaption className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={() => (playing ? stop() : play({ bpm: example.bpm ?? 72 }))}
            className="inline-flex min-h-9 items-center gap-1.5 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            {playing ? <Square className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
            {playing ? 'Dừng' : 'Nghe'}
          </button>
          {example.caption && <span>{example.caption}</span>}
        </figcaption>
      )}
    </figure>
  );
}
