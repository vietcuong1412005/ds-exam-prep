import { useRef, useState } from 'react';
import { ChevronRight, Download, Plus, Search, SlidersHorizontal, Upload } from 'lucide-react';
import guidesRaw from '../../data/ielts.json';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import type { IeltsGuide, IeltsNote, IeltsNoteDraft, IeltsSkill } from '../../types/ielts';
import { downloadNotes, mergeNotes, parseNotesFile } from '../../utils/ieltsNotes';
import { BUTTON, BUTTON_PRIMARY, CARD, FIELD } from '../layout/ui';
import { NoteCard } from './NoteCard';
import { NoteForm } from './NoteForm';

const guides = guidesRaw as IeltsGuide[];
const EMPTY_DRAFT: IeltsNoteDraft = { title: '', content: '', kind: 'own', source: '' };
// Ít ghi chú thì chưa cần ô tìm và bộ lọc
const FILTER_FROM = 4;

function GuideList({ title, items }: { title: string; items: string[] }) {
  return (
    <section>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-2 max-w-prose list-disc space-y-1.5 pl-5 leading-relaxed text-slate-700 dark:text-slate-300">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export function IeltsView({ skill }: { skill: IeltsSkill }) {
  const [notes, setNotes] = useLocalStorage<IeltsNote[]>('ielts-notes', []);
  // Bản đang viết dở của từng kỹ năng, không mất khi chuyển tab hay tải lại trang
  const [drafts, setDrafts] = useLocalStorage<Partial<Record<IeltsSkill, IeltsNoteDraft>>>('ielts-note-drafts', {});
  const [editing, setEditing] = useState<{ id: string; draft: IeltsNoteDraft } | null>(null);
  const [deleted, setDeleted] = useState<IeltsNote | null>(null);
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState<'all' | IeltsNote['kind']>('all');
  const [showOptions, setShowOptions] = useState(false);
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const guide = guides.find((g) => g.id === skill) ?? guides[0];
  const draft = drafts[skill];
  const skillNotes = notes.filter((n) => n.skill === skill);
  const canFilter = skillNotes.length >= FILTER_FROM;
  const query = search.trim().toLowerCase();
  const visible = skillNotes
    .filter(
      (n) =>
        !canFilter ||
        ((kind === 'all' || n.kind === kind) &&
          `${n.title}\n${n.content}\n${n.source}`.toLowerCase().includes(query))
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));

  const setDraft = (value: IeltsNoteDraft | undefined) => setDrafts((prev) => ({ ...prev, [skill]: value }));
  const clean = (value: IeltsNoteDraft): IeltsNoteDraft => ({
    kind: value.kind,
    title: value.title.trim(),
    content: value.content.trim(),
    source: value.kind === 'collected' ? value.source.trim() : '',
  });
  const patch = (id: string, change: Partial<IeltsNote>) =>
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...change } : n)));

  const addNote = () => {
    if (!draft) return;
    const now = new Date().toISOString();
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    setNotes((prev) => [{ ...clean(draft), id, skill, pinned: false, createdAt: now, updatedAt: now }, ...prev]);
    setDraft(undefined);
    setSearch('');
    setKind('all');
  };

  const importFile = async (file: File) => {
    const incoming = parseNotesFile(await file.text());
    if (incoming) setNotes((prev) => mergeNotes(prev, incoming));
    setMessage(incoming ? `Đã nhập ${incoming.length} kinh nghiệm.` : 'File không đúng định dạng sao lưu.');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{guide.label}</h1>

      <details key={skill} open={skillNotes.length === 0 ? true : undefined} className={`${CARD} group`}>
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 px-4 py-3 font-semibold sm:px-6 [&::-webkit-details-marker]:hidden">
          <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90" />
          Cấu trúc bài thi và cách làm
        </summary>
        <div className="grid gap-6 px-4 pb-5 sm:px-6 sm:pb-6 lg:grid-cols-2 lg:gap-10">
          <GuideList title="Cấu trúc" items={guide.format} />
          <GuideList title="Cách làm" items={guide.method} />
        </div>
      </details>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-lg font-bold">Kinh nghiệm</h2>
          <button
            type="button"
            onClick={() => setShowOptions((v) => !v)}
            aria-expanded={showOptions}
            aria-controls="ielts-options"
            className={BUTTON}
          >
            <SlidersHorizontal className="h-4 w-4" /> Tùy chọn
          </button>
          {!draft && (
            <button type="button" onClick={() => setDraft(EMPTY_DRAFT)} className={BUTTON_PRIMARY}>
              <Plus className="h-4 w-4" /> Thêm
            </button>
          )}
        </div>

        {showOptions && (
          <div id="ielts-options" className={`${CARD} space-y-3 p-4 sm:p-5`}>
            <p className="max-w-prose text-sm leading-relaxed">
              Kinh nghiệm chỉ lưu trên trình duyệt này. Tải file về để sao lưu, chuyển sang máy khác hoặc gửi cho bạn bè.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={notes.length === 0} onClick={() => downloadNotes(notes)} className={BUTTON}>
                <Download className="h-4 w-4" /> Tải về cả 4 kỹ năng
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void importFile(file);
                  e.target.value = '';
                }}
              />
              <button type="button" onClick={() => fileRef.current?.click()} className={BUTTON}>
                <Upload className="h-4 w-4" /> Nhập file
              </button>
            </div>
            {message && <p role="status" className="text-sm">{message}</p>}
          </div>
        )}

        {draft && (
          <NoteForm
            key={skill}
            heading="Thêm kinh nghiệm"
            draft={draft}
            onChange={setDraft}
            onSave={addNote}
            onCancel={() => setDraft(undefined)}
          />
        )}

        {canFilter && (
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-48 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm kinh nghiệm"
                aria-label="Tìm kinh nghiệm"
                className={`${FIELD} w-full pl-9`}
              />
            </div>
            <select
              aria-label="Loại"
              value={kind}
              onChange={(e) => setKind(e.target.value as typeof kind)}
              className={FIELD}
            >
              <option value="all">Tất cả</option>
              <option value="own">Tự đúc kết</option>
              <option value="collected">Gom nhặt</option>
            </select>
          </div>
        )}

        {deleted && (
          <p role="status" className={`${CARD} flex items-center justify-between gap-3 py-2 pl-4 pr-2`}>
            Đã xóa một kinh nghiệm.
            <button
              type="button"
              onClick={() => {
                setNotes((prev) => mergeNotes(prev, [deleted]));
                setDeleted(null);
              }}
              className={BUTTON}
            >
              Hoàn tác
            </button>
          </p>
        )}

        {visible.map((note) =>
          editing?.id === note.id ? (
            <NoteForm
              key={note.id}
              heading="Sửa kinh nghiệm"
              draft={editing.draft}
              onChange={(value) => setEditing({ id: note.id, draft: value })}
              onSave={() => {
                patch(note.id, { ...clean(editing.draft), updatedAt: new Date().toISOString() });
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <NoteCard
              key={note.id}
              note={note}
              onEdit={() =>
                setEditing({
                  id: note.id,
                  draft: { title: note.title, content: note.content, kind: note.kind, source: note.source },
                })
              }
              onDelete={() => {
                setNotes((prev) => prev.filter((n) => n.id !== note.id));
                setDeleted(note);
              }}
              onTogglePin={() => patch(note.id, { pinned: !note.pinned })}
            />
          )
        )}

        {visible.length === 0 && !draft && (
          <p className="rounded-2xl border border-dashed border-slate-300 px-6 py-10 text-center text-slate-600 dark:border-slate-700 dark:text-slate-400">
            {skillNotes.length > 0
              ? 'Không có kinh nghiệm nào khớp.'
              : `Chưa có gì. Bấm “Thêm” để ghi kinh nghiệm ${guide.label} đầu tiên.`}
          </p>
        )}
      </section>
    </div>
  );
}
