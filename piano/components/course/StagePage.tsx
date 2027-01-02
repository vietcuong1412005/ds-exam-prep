import { CARD } from '../../../src/components/layout/ui';
import { drills, lessonNumber, lessonsOf, noteOfLesson, questionsOf, rhythms, stageNumber } from '../../lib/course';
import { midiOf } from '../../lib/music';
import { countDone, drillStore, progressStore, quizStore, rhythmStore, useStore } from '../../lib/storage';
import type { Section, Stage } from '../../types';
import { Keyboard } from '../keyboard/Keyboard';
import { Prose } from '../Prose';
import { ExampleScore } from '../staff/ExampleScore';
import { BookRefs } from './BookRefs';
import { LinkList } from './LinkList';

/** Bài giảng của một chặng: nhạc lý, mẹo, bài luyện, sách tham khảo */
export function StagePage({ stage }: { stage: Stage }) {
  const progress = useStore(progressStore);
  const drillRecords = useStore(drillStore);
  const rhythmRecords = useStore(rhythmStore);
  const answers = useStore(quizStore);
  const list = lessonsOf(stage.id);
  const questions = questionsOf(stage.id);
  const right = questions.filter((question) => answers[question.id]).length;
  const taps = rhythms.filter((rhythm) => rhythm.stage === stage.id);

  return (
    <article>
      <p className="text-sm text-slate-500 dark:text-slate-400">Chặng {stageNumber(stage.id)}</p>
      <h1 className="mt-1 text-2xl font-bold">{stage.title}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">{stage.lead}</p>

      {stage.sections.map((section) => (
        <SectionView key={section.title} section={section} />
      ))}

      <div className={`${CARD} mt-10 p-5`}>
        <h2 className="text-lg font-semibold">Mẹo luyện tập</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          {stage.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </div>

      <div className={`${CARD} mt-4 px-5 pt-5 pb-2`}>
        <h2 className="text-lg font-semibold">Luyện tập của chặng</h2>
        <LinkList
          items={[
            { to: `trac-nghiem/${stageNumber(stage.id)}`, title: 'Câu hỏi ôn', detail: `${right}/${questions.length} câu đúng`, done: right === questions.length },
            { to: `thi-tau/${stage.id}`, title: 'Đọc nốt', detail: 'Mọi nốt xuất hiện trong chặng' },
            ...taps.map((rhythm) => ({ to: `tiet-tau/${rhythm.id}`, title: `Gõ tiết tấu: ${rhythm.title}`, detail: rhythm.focus, done: (rhythmRecords[rhythm.id]?.best ?? 0) >= 90 })),
            ...drills.filter((drill) => drill.stage === stage.id).map((drill) => ({ to: `luyen-ngon/${drill.id}`, title: drill.title, detail: drill.source, done: drillRecords[drill.id]?.best === 100 })),
          ]}
        />
      </div>

      <div className={`${CARD} mt-4 px-5 pt-5 pb-2`}>
        <h2 className="text-lg font-semibold">
          Video của chặng <span className="font-normal text-slate-500 dark:text-slate-400">({countDone(progress, list)}/{list.length})</span>
        </h2>
        <LinkList items={list.map((lesson) => ({ to: `bai/${lesson.lessonCode}`, title: noteOfLesson(lesson).title, detail: `${lessonNumber(lesson)} · ${lesson.duration}`, done: progress[lesson.lessonCode]?.done }))} />
      </div>

      <div className={`${CARD} mt-4 p-5`}>
        <h2 className="mb-4 text-lg font-semibold">Đọc thêm trong sách</h2>
        <BookRefs refs={stage.refs} />
      </div>
    </article>
  );
}

function SectionView({ section }: { section: Section }) {
  return (
    <section className="mt-9">
      <h2 className="text-lg font-semibold">{section.title}</h2>
      <div className="mt-2 space-y-3 leading-relaxed text-slate-700 dark:text-slate-300">
        {section.body.map((text) => (
          <p key={text}>
            <Prose text={text} />
          </p>
        ))}
      </div>
      {section.table && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                {section.table.head.map((cell) => (
                  <th key={cell} className="px-4 py-2.5 font-semibold">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {section.table.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => (
                    <td key={i} className={`px-4 py-2.5 ${i === 0 ? 'font-medium' : ''}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {section.example && (
        <div className="mt-4">
          <ExampleScore example={section.example} />
        </div>
      )}
      {section.keys && <KeyFigure notes={section.keys.notes} caption={section.keys.caption} />}
    </section>
  );
}

/** Hình bàn phím có tô các phím được nhắc tới; bấm nghe được */
function KeyFigure({ notes, caption }: { notes: string[]; caption: string }) {
  const midis = notes.map(midiOf);
  const low = Math.floor(Math.min(...midis) / 12) * 12;
  const high = Math.max(low + 23, Math.ceil((Math.max(...midis) + 1) / 12) * 12 - 1);
  return (
    <figure className="mt-4 max-w-xl">
      <Keyboard compact low={low} high={high} marks={new Map(midis.map((midi) => [midi, {}]))} label={caption} />
      <figcaption className="mt-2 text-sm text-slate-600 dark:text-slate-400">{caption}</figcaption>
    </figure>
  );
}
