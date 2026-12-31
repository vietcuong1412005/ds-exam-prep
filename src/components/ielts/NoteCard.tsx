import { Pencil, Pin, Trash2 } from 'lucide-react';
import type { IeltsNote } from '../../types/ielts';
import { CARD } from '../layout/ui';

interface NoteCardProps {
  note: IeltsNote;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
}

const ICON_BUTTON =
  'inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800';

export function NoteCard({ note, onEdit, onDelete, onTogglePin }: NoteCardProps) {
  const isLink = /^https?:\/\//i.test(note.source);
  return (
    <article className={`${CARD} p-4 sm:p-6`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 pt-2">
          {note.title && <h3 className="break-words text-lg font-semibold leading-snug">{note.title}</h3>}
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {note.kind === 'own' ? 'Tự đúc kết' : 'Gom nhặt'}, {new Date(note.updatedAt).toLocaleDateString('vi-VN')}
          </p>
        </div>
        <div className="flex shrink-0">
          <button
            type="button"
            onClick={onTogglePin}
            aria-pressed={note.pinned}
            aria-label={note.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
            title={note.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
            className={ICON_BUTTON}
          >
            <Pin className={`h-4 w-4 ${note.pinned ? 'fill-current text-indigo-600 dark:text-indigo-400' : ''}`} />
          </button>
          <button type="button" onClick={onEdit} aria-label="Sửa" title="Sửa" className={ICON_BUTTON}>
            <Pencil className="h-4 w-4" />
          </button>
          <button type="button" onClick={onDelete} aria-label="Xóa" title="Xóa" className={ICON_BUTTON}>
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      <p className="mt-3 max-w-prose whitespace-pre-wrap break-words leading-relaxed">{note.content}</p>
      {note.kind === 'collected' && note.source && (
        <p className="mt-3 break-all text-sm text-slate-600 dark:text-slate-400">
          Nguồn:{' '}
          {isLink ? (
            <a href={note.source} target="_blank" rel="noreferrer" className="text-indigo-700 underline dark:text-indigo-300">
              {note.source}
            </a>
          ) : (
            note.source
          )}
        </p>
      )}
    </article>
  );
}
