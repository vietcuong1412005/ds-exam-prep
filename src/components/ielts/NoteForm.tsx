import type { IeltsNoteDraft } from '../../types/ielts';
import { BUTTON, BUTTON_PRIMARY, CARD, FIELD, Segmented } from '../layout/ui';

interface NoteFormProps {
  heading: string;
  draft: IeltsNoteDraft;
  onChange: (draft: IeltsNoteDraft) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function NoteForm({ heading, draft, onChange, onSave, onCancel }: NoteFormProps) {
  return (
    <form
      aria-label={heading}
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.content.trim()) onSave();
      }}
      className={`${CARD} space-y-4 p-4 sm:p-6`}
    >
      <h3 className="font-semibold">{heading}</h3>
      <Segmented
        label="Loại kinh nghiệm"
        value={draft.kind}
        onChange={(kind) => onChange({ ...draft, kind })}
        className="w-full sm:w-auto"
        options={[
          { value: 'own', label: 'Tự đúc kết' },
          { value: 'collected', label: 'Gom nhặt' },
        ]}
      />
      <label className="block text-sm font-medium">
        Tiêu đề (không bắt buộc)
        <input
          value={draft.title}
          onChange={(e) => onChange({ ...draft, title: e.target.value })}
          className={`${FIELD} mt-1.5 block w-full font-normal`}
        />
      </label>
      <label className="block text-sm font-medium">
        Nội dung
        <textarea
          autoFocus
          required
          rows={6}
          value={draft.content}
          onChange={(e) => onChange({ ...draft, content: e.target.value })}
          className={`${FIELD} mt-1.5 block w-full resize-y font-normal leading-relaxed`}
        />
      </label>
      {draft.kind === 'collected' && (
        <label className="block text-sm font-medium">
          Nguồn (link hoặc tên, không bắt buộc)
          <input
            value={draft.source}
            onChange={(e) => onChange({ ...draft, source: e.target.value })}
            className={`${FIELD} mt-1.5 block w-full font-normal`}
          />
        </label>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={!draft.content.trim()} className={BUTTON_PRIMARY}>Lưu</button>
        <button type="button" onClick={onCancel} className={BUTTON}>Hủy</button>
      </div>
    </form>
  );
}
