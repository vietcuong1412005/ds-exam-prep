import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { BUTTON, CARD, FIELD } from '../../../src/components/layout/ui';
import { findDrill, findRhythm, lessonNumber, lessons, noteOfLesson, questionsOf, skillLabel, stageNumber, stages, TYPE_LABEL } from '../../lib/course';
import { noteLabel } from '../../lib/music';
import { href } from '../../lib/route';
import { drillStore, lastLessonStore, progressStore, rhythmStore, settingsStore, updateProgress, useStore, type LessonProgress } from '../../lib/storage';
import type { Lesson } from '../../types';
import { Metronome } from '../practice/Metronome';
import { LinkList } from './LinkList';

type Check = 'video' | 'hands' | 'together' | 'done';

/** Bài lý thuyết không có phần tập tay; bài một tay không có phần ghép */
function checksOf(lesson: Lesson): { id: Check; label: string }[] {
  const { clef } = lesson.practiceConfig;
  return [
    { id: 'video', label: 'Đã xem video' },
    ...(lesson.lessonType === 'theory'
      ? []
      : clef === 'grand'
        ? [
            { id: 'hands' as const, label: 'Tập tay riêng' },
            { id: 'together' as const, label: 'Ghép 2 tay mượt' },
          ]
        : [{ id: 'hands' as const, label: `Tập ${clef === 'bass' ? 'tay trái' : 'tay phải'} trôi chảy` }]),
    { id: 'done', label: 'Hoàn thành bài' },
  ];
}

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const code = lesson.lessonCode;
  const note = noteOfLesson(lesson);
  const progress = useStore(progressStore)[code] ?? {};
  const drillRecords = useStore(drillStore);
  const rhythmRecords = useStore(rhythmStore);
  const { noteNames } = useStore(settingsStore);
  const { bpmRange, timeSignature, notes, clef } = lesson.practiceConfig;
  const stage = stages.find(({ id }) => id === lesson.moduleId)!;
  const prev = lessons[lesson.order - 2];
  const next = lessons[lesson.order];

  useEffect(() => lastLessonStore.set(code), [code]);

  return (
    <article>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        <a href={href(`chang/${stageNumber(stage.id)}`)} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
          Chặng {stageNumber(stage.id)}
        </a>{' '}
        · {lessonNumber(lesson)} · {TYPE_LABEL[lesson.lessonType]}
      </p>
      <h1 className="mt-1 text-2xl font-bold">{note.title}</h1>

      <div className="mt-4 aspect-video overflow-hidden rounded-2xl bg-slate-900">
        <iframe
          key={lesson.videoId}
          src={lesson.embedUrl}
          title={`Video ${note.title}`}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          // YouTube từ chối phát (lỗi 153) nếu trang nhúng không gửi nguồn
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="h-full w-full border-0"
        />
      </div>
      <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500 dark:text-slate-400">
        <span>Hùng Music · {lesson.duration}</span>
        <a href={lesson.youtubeUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 font-medium text-indigo-600 hover:underline dark:text-indigo-400">
          Mở trên YouTube
          <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
      </p>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[3fr_2fr]">
        <section className={`${CARD} p-5`}>
          <h2 className="text-lg font-semibold">Trọng tâm luyện tập</h2>
          <p className="mt-2 font-medium">{note.goal}</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-slate-700 dark:text-slate-300">
            {note.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          {note.tips.map((tip) => (
            <p key={tip} className="mt-3 rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-950 dark:bg-indigo-500/10 dark:text-indigo-100">
              {tip}
            </p>
          ))}
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
            <dt className="text-slate-500 dark:text-slate-400">Kỹ năng</dt>
            <dd>{lesson.skills.map(skillLabel).join(', ')}</dd>
            <dt className="text-slate-500 dark:text-slate-400">Khóa nhạc</dt>
            <dd>{clef === 'grand' ? 'Khóa Sol và khóa Fa' : clef === 'bass' ? 'Khóa Fa' : 'Khóa Sol'}</dd>
            <dt className="text-slate-500 dark:text-slate-400">Phạm vi nốt</dt>
            <dd>{notes.map((name) => noteLabel(name, noteNames)).join(', ')}</dd>
            <dt className="text-slate-500 dark:text-slate-400">Nhịp, tốc độ</dt>
            <dd>
              {timeSignature}, {bpmRange[0]} tới {bpmRange[1]} BPM
            </dd>
          </dl>
        </section>

        <section className={`${CARD} p-5`}>
          <h2 className="text-lg font-semibold">Nhật ký của bạn</h2>
          <ul className="mt-2">
            {checksOf(lesson).map(({ id, label }) => (
              <li key={id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input type="checkbox" checked={Boolean(progress[id])} onChange={(event) => updateProgress(code, { [id]: event.target.checked })} className="h-5 w-5 accent-emerald-600" />
                  {label}
                </label>
              </li>
            ))}
          </ul>
          {lesson.lessonType !== 'theory' && <BpmLog key={`bpm-${code}`} code={code} progress={progress} target={bpmRange[1]} />}
          <label className="mt-4 block text-sm font-medium" htmlFor="lesson-note">
            Chỗ hay vấp
          </label>
          <textarea
            id="lesson-note"
            rows={4}
            value={progress.note ?? ''}
            onChange={(event) => updateProgress(code, { note: event.target.value })}
            placeholder="Ô nhịp 5 hay bấm sớm phách 4"
            className={`${FIELD} mt-1.5 w-full resize-y`}
          />
        </section>
      </div>

      <section className={`${CARD} mt-4 px-5 pt-5 pb-2`}>
        <h2 className="text-lg font-semibold">Luyện kèm bài này</h2>
        <LinkList
          items={[
            { to: `thi-tau/${code}`, title: 'Đọc nốt của bài', detail: `${notes.length} nốt, hỏi nhiều hơn ở nốt bạn hay nhầm` },
            ...note.rhythms.map(findRhythm).flatMap((rhythm) => (rhythm ? [{ to: `tiet-tau/${rhythm.id}`, title: `Gõ tiết tấu: ${rhythm.title}`, detail: rhythm.focus, done: (rhythmRecords[rhythm.id]?.best ?? 0) >= 90 }] : [])),
            ...note.drills.map(findDrill).flatMap((drill) => (drill ? [{ to: `luyen-ngon/${drill.id}`, title: drill.title, detail: drill.focus, done: drillRecords[drill.id]?.best === 100 }] : [])),
            { to: `trac-nghiem/${stageNumber(stage.id)}`, title: `Câu hỏi ôn Chặng ${stageNumber(stage.id)}`, detail: `${questionsOf(stage.id).length} câu` },
          ]}
        />
      </section>

      <div className="mt-4">
        <Metronome key={code} range={bpmRange} time={timeSignature} />
      </div>

      <nav aria-label="Chuyển bài" className="mt-6 flex flex-wrap justify-between gap-3">
        {prev ? (
          <a href={href(`bai/${prev.lessonCode}`)} className={`${BUTTON} min-w-0 max-w-full`}>
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">Bài trước: {noteOfLesson(prev).title}</span>
          </a>
        ) : (
          <span />
        )}
        {next && (
          <a href={href(`bai/${next.lessonCode}`)} className={`${BUTTON} min-w-0 max-w-full`}>
            <span className="truncate">Bài tiếp: {noteOfLesson(next).title}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
          </a>
        )}
      </nav>
    </article>
  );
}

function BpmLog({ code, progress, target }: { code: string; progress: LessonProgress; target: number }) {
  // Giữ chữ đang gõ riêng, vì gõ "7" trước "75" không phải là một tốc độ hợp lệ
  const [text, setText] = useState(progress.bpm ? String(progress.bpm) : '');
  const bpm = progress.bpm ?? 0;
  return (
    <div className="mt-2">
      <label className="flex flex-wrap items-center gap-2 text-sm font-medium">
        Tốc độ đạt được
        <input
          type="number"
          inputMode="numeric"
          min={20}
          max={300}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            const value = Number(event.target.value);
            updateProgress(code, { bpm: value >= 20 && value <= 300 ? Math.round(value) : undefined });
          }}
          className={`${FIELD} w-20 tabular-nums`}
        />
        <span className="font-normal text-slate-600 dark:text-slate-400">/ mục tiêu {target} BPM</span>
      </label>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className={`h-full rounded-full transition-all ${bpm >= target ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${Math.min(100, (bpm / target) * 100)}%` }} />
      </div>
    </div>
  );
}
