import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink, FileText } from 'lucide-react';
import { BUTTON, CARD, FIELD } from '../../../src/components/layout/ui';
import { moduleOf, stageNumber, stages } from '../../lib/course';
import { href } from '../../lib/route';
import { MAX_BPM, MIN_BPM, notesStore, taskStore, updateTask, useStore } from '../../lib/storage';
import type { Stage, Task } from '../../types';
import { Metronome } from '../practice/Metronome';
import { VideoPlayer } from './VideoPlayer';

/** Trang tập với đàn thật của một chặng: checklist, BPM, video, tài liệu, ghi chú */
export function StagePage({ stage }: { stage: Stage }) {
  const records = useStore(taskStore);
  const note = useStore(notesStore)[stage.id] ?? '';
  const number = stageNumber(stage.id);
  const { videos, webLinks, localPdfs, folder } = moduleOf(stage.id);
  const done = stage.tasks.filter(({ id }) => records[id]?.done).length;
  return (
    <div>
      <a href={href('')} className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
        <ArrowLeft className="h-5 w-5" aria-hidden />
        Lộ trình
      </a>
      <h1 className="text-2xl font-bold">
        Chặng {number}: {stage.title}
      </h1>
      <p className="mt-1 text-slate-600 sm:text-lg dark:text-slate-400">{stage.lead}</p>

      <div className="mt-7 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold">Tập với đàn</h2>
        <span className="text-sm tabular-nums text-slate-600 dark:text-slate-400">
          Xong {done}/{stage.tasks.length}
        </span>
      </div>
      <ul className={`${CARD} mt-3 divide-y divide-slate-100 dark:divide-slate-800`}>
        {stage.tasks.map((task) => (
          <TaskRow key={task.id} task={task} />
        ))}
      </ul>
      <div className="mt-3">
        <Metronome />
      </div>

      {videos.length > 0 && (
        <>
          <h2 className="mt-9 text-lg font-semibold">Video</h2>
          <div className={`${CARD} mt-3 p-3 sm:p-4`}>
            <VideoPlayer videos={videos} />
          </div>
        </>
      )}

      {(webLinks.length > 0 || localPdfs.length > 0) && <h2 className="mt-9 text-lg font-semibold">Tài liệu</h2>}
      {localPdfs.length > 0 && (
        <section className={`${CARD} mt-3 px-5 pt-4 pb-2`}>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Sách trong thư mục <code className="break-all">{folder}</code> trên máy bạn
          </p>
          <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
            {localPdfs.map((path, i) => (
              <li key={path} className="flex gap-3 py-3">
                <FileText className="mt-0.5 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
                <span className="min-w-0">
                  <span className="block font-medium break-all">{path.split('/').at(-1)}</span>
                  <span className="block text-slate-700 dark:text-slate-300">{stage.books[i]}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {webLinks.length > 0 && (
        <ul className={`${CARD} mt-3 divide-y divide-slate-100 px-5 dark:divide-slate-800`}>
          {webLinks.map(({ title, url }) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noreferrer" className="group flex min-h-13 items-center justify-between gap-4 py-2.5 font-medium text-indigo-700 dark:text-indigo-300">
                <span className="group-hover:underline">{title}</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      )}

      <label htmlFor="stage-note" className="mt-9 block text-lg font-semibold">
        Ghi chú của bạn
      </label>
      <textarea
        id="stage-note"
        rows={5}
        value={note}
        onChange={(event) => notesStore.set((all) => ({ ...all, [stage.id]: event.target.value }))}
        placeholder="Chỗ hay vấp, tốc độ hôm nay, bài muốn tập…"
        className={`${FIELD} mt-3 w-full resize-y p-4`}
      />
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Tự lưu trong trình duyệt này.</p>

      {stages[number] && (
        <div className="mt-8 flex justify-end">
          <a href={href(`chang/${number + 1}`)} className={BUTTON}>
            Chặng {number + 1}: {stages[number].title}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
      )}
    </div>
  );
}

function TaskRow({ task }: { task: Task }) {
  const record = useStore(taskStore)[task.id];
  const done = record?.done ?? false;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
      <label className="flex min-h-11 min-w-0 flex-1 basis-72 cursor-pointer items-center gap-3.5">
        <input type="checkbox" checked={done} onChange={(event) => updateTask(task.id, { done: event.target.checked })} className="peer sr-only" />
        <span
          aria-hidden
          className={`flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg border-2 transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-500 ${
            done ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-400 dark:border-slate-500'
          }`}
        >
          {done && <Check className="h-4.5 w-4.5" />}
        </span>
        <span>
          <span className={`block font-medium ${done ? 'text-slate-500 dark:text-slate-400' : ''}`}>{task.text}</span>
          {task.detail && <span className="block text-sm text-slate-600 dark:text-slate-400">{task.detail}</span>}
        </span>
      </label>
      <div className="ml-10 flex items-center gap-3 sm:ml-0">
        {task.tool && (
          <a href={href(task.tool)} className="inline-flex min-h-10 items-center px-1 text-sm font-medium whitespace-nowrap text-indigo-700 hover:underline dark:text-indigo-300">
            Tập trên web
          </a>
        )}
        {task.bpm && <BpmField task={task} value={record?.bpm} goal={task.bpm} />}
      </div>
    </li>
  );
}

/** Ô ghi BPM đạt được; gõ xong mới lưu để không tự sửa lúc đang gõ dở */
function BpmField({ task, value, goal }: { task: Task; value?: number; goal: number }) {
  const [draft, setDraft] = useState<string | null>(null);
  const save = () => {
    if (draft === null) return;
    const number = Math.round(Number(draft));
    updateTask(task.id, { bpm: draft.trim() && Number.isFinite(number) ? Math.min(MAX_BPM, Math.max(MIN_BPM, number)) : undefined });
    setDraft(null);
  };
  const reached = value !== undefined && value >= goal;
  return (
    <label className="inline-flex items-center gap-2 text-sm tabular-nums">
      <input
        type="number"
        inputMode="numeric"
        min={MIN_BPM}
        max={MAX_BPM}
        value={draft ?? value ?? ''}
        placeholder="BPM"
        aria-label={`BPM đạt được: ${task.text}`}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
        className={`${FIELD} w-20 text-center font-semibold ${reached ? 'border-emerald-600 dark:border-emerald-500' : ''}`}
      />
      <span className="w-18 text-slate-600 dark:text-slate-400">/ {goal} BPM</span>
    </label>
  );
}
