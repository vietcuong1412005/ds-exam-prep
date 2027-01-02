import { Volume2 } from 'lucide-react';
import { CARD } from '../../../src/components/layout/ui';
import notesRaw from '../../data/notes.json';
import { soundShape } from '../../lib/audio';
import { findSchema } from '../../lib/course';
import { href } from '../../lib/route';
import { chordLabel, voicing } from '../../lib/theory.js';
import type { NoteGroup, NoteSection } from '../../types';
import { LoopListen } from '../sims/Loops';

const groups = notesRaw as unknown as NoteGroup[];
const ignore = () => {};

/** Sổ tay để tra nhanh, hợp âm và vòng nào cũng bấm nghe được */
export function NotesPage({ item }: { item?: string }) {
  const group = groups.find(({ id }) => id === item) ?? groups[0];
  return (
    <div>
      <h1 className="text-2xl font-bold">Sổ tay hòa âm</h1>
      <nav aria-label="Các phần của sổ tay" className="mt-4 flex flex-wrap gap-2">
        {groups.map(({ id, title }) => (
          <a
            key={id}
            href={href(`so-tay/${id}`)}
            aria-current={id === group.id ? 'page' : undefined}
            className={`inline-flex min-h-10 items-center rounded-xl px-3.5 text-sm font-semibold transition ${
              id === group.id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-200/70 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700'
            }`}
          >
            {title}
          </a>
        ))}
      </nav>
      <div className="mt-6 space-y-5">
        {group.sections.map((section) => (
          <Section key={section.id} section={section} />
        ))}
      </div>
      <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
        Viết lại và rút gọn từ{' '}
        <a href="https://viva.pressbooks.pub/openmusictheory/" target="_blank" rel="noreferrer" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
          Open Music Theory
        </a>
        , giấy phép CC BY-SA 4.0.
      </p>
    </div>
  );
}

function Section({ section: { title, body, table, schemas } }: { section: NoteSection }) {
  return (
    <section className={`${CARD} p-5 sm:p-6`}>
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 space-y-1.5">
        {body.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      {table && <Table table={table} />}
      {schemas && (
        <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
          <LoopListen config={{ schemas: schemas.map((id) => findSchema(id).id) }} onDone={ignore} />
        </div>
      )}
    </section>
  );
}

function Table({ table: { head, rows, play } }: { table: NonNullable<NoteSection['table']> }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-max text-left">
        <thead>
          <tr className="text-sm text-slate-600 dark:text-slate-400">
            {head.map((cell) => (
              <th key={cell} className="pr-6 pb-2 font-medium">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join()} className="border-t border-slate-100 dark:border-slate-800">
              {row.map((cell, i) => (
                <td key={i} className="py-1.5 pr-6">
                  {i === play ? (
                    <button
                      type="button"
                      aria-label={`Nghe ${chordLabel(cell)}`}
                      onClick={() => soundShape(voicing(cell))}
                      className="-ml-2 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-4 w-4 text-indigo-600 dark:text-indigo-300" aria-hidden />
                      {chordLabel(cell)}
                    </button>
                  ) : (
                    cell
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
