import type { IeltsNote, IeltsSkill } from '../types/ielts';

const SKILLS: IeltsSkill[] = ['listening', 'reading', 'writing', 'speaking'];

/** Đọc file sao lưu, trả về null nếu không đúng định dạng. */
export function parseNotesFile(text: string): IeltsNote[] | null {
  try {
    const data: unknown = JSON.parse(text);
    const list = (data as { notes?: unknown } | null)?.notes;
    if (!Array.isArray(list)) return null;
    const notes: IeltsNote[] = [];
    for (const raw of list as Partial<IeltsNote>[]) {
      if (!raw || typeof raw.id !== 'string' || typeof raw.content !== 'string' || !SKILLS.includes(raw.skill as IeltsSkill)) {
        return null;
      }
      const toDate = (value: unknown) =>
        typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : new Date().toISOString();
      notes.push({
        id: raw.id,
        skill: raw.skill as IeltsSkill,
        title: typeof raw.title === 'string' ? raw.title : '',
        content: raw.content,
        kind: raw.kind === 'collected' ? 'collected' : 'own',
        source: typeof raw.source === 'string' ? raw.source : '',
        pinned: raw.pinned === true,
        createdAt: toDate(raw.createdAt),
        updatedAt: toDate(raw.updatedAt),
      });
    }
    return notes;
  } catch {
    return null;
  }
}

/** Gộp theo id. Trùng id thì giữ bản sửa gần nhất. */
export function mergeNotes(current: IeltsNote[], incoming: IeltsNote[]): IeltsNote[] {
  const byId = new Map(current.map((note) => [note.id, note]));
  for (const note of incoming) {
    const existing = byId.get(note.id);
    if (!existing || Date.parse(note.updatedAt) > Date.parse(existing.updatedAt)) byId.set(note.id, note);
  }
  return Array.from(byId.values());
}

export function downloadNotes(notes: IeltsNote[]) {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, notes }, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `ielts-kinh-nghiem-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
