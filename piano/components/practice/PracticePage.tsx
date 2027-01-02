import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CARD, FIELD } from '../../../src/components/layout/ui';
import { drills, findDrill, findLesson, findRhythm, findStage, lessonNumber, lessons, noteOfLesson, rhythms, stageNumber, stages } from '../../lib/course';
import { usePressed } from '../../lib/input';
import { nameOf, noteLabel } from '../../lib/music';
import { href } from '../../lib/route';
import { drillStore, lastLessonStore, rhythmStore, settingsStore, useStore } from '../../lib/storage';
import type { Drill, Example } from '../../types';
import { LinkList } from '../course/LinkList';
import { PianoDock } from '../keyboard/PianoDock';
import { Score } from '../staff/Score';
import { DrillPlayer } from './DrillPlayer';
import { Metronome } from './Metronome';
import { ReadingLab } from './ReadingLab';
import { RhythmTrainer } from './RhythmTrainer';

const ROOMS = [
  { id: 'thi-tau', label: 'Thị tấu' },
  { id: 'luyen-ngon', label: 'Luyện ngón' },
  { id: 'tiet-tau', label: 'Tiết tấu' },
  { id: 'dan', label: 'Đàn tự do' },
] as const;
export type Room = (typeof ROOMS)[number]['id'];
export const isRoom = (value: string): value is Room => ROOMS.some((room) => room.id === value);

export function PracticePage({ room, item }: { room: Room; item: string | undefined }) {
  const last = useStore(lastLessonStore);
  const source = item && (findLesson(item) || findStage(item)) ? item : last || lessons[0].lessonCode;
  // Đang mở một bài thì nhường chỗ cho bản nhạc, đã có nút về danh sách
  const inside = (room === 'luyen-ngon' && findDrill(item)) || (room === 'tiet-tau' && findRhythm(item));
  return (
    <div>
      <nav aria-label="Phòng tập" hidden={Boolean(inside)} className={`-mx-1 mb-4 gap-1 overflow-x-auto px-1 sm:mb-5 ${inside ? '' : 'flex'}`}>
        {ROOMS.map(({ id, label }) => (
          <a
            key={id}
            href={href(id === 'thi-tau' ? `thi-tau/${source}` : id)}
            aria-current={room === id ? 'page' : undefined}
            className={`inline-flex min-h-10 items-center rounded-xl px-2.5 text-sm sm:px-3.5 font-semibold whitespace-nowrap transition ${
              room === id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            {label}
          </a>
        ))}
      </nav>
      {room === 'thi-tau' && (
        <>
          <h1 className="sr-only">Luyện đọc nốt</h1>
          <ReadingLab source={source} />
        </>
      )}
      {room === 'luyen-ngon' && <DrillRoom item={item} last={last} />}
      {room === 'tiet-tau' && <RhythmRoom item={item} />}
      {room === 'dan' && <FreePiano />}
    </div>
  );
}

function Back({ to, label }: { to: string; label: string }) {
  return (
    <a href={href(to)} className="-ml-2 inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
      <ArrowLeft className="h-4 w-4" aria-hidden />
      {label}
    </a>
  );
}

function DrillRoom({ item, last }: { item: string | undefined; last: string }) {
  const drill = findDrill(item);
  const [stage, setStage] = useState(findLesson(last)?.moduleId ?? 'm1');
  const records = useStore(drillStore);

  if (drill) {
    const siblings = drills.filter((other) => other.stage === drill.stage);
    const next = siblings[siblings.indexOf(drill) + 1];
    return (
      <div>
        <Back to="luyen-ngon" label="Các bài luyện ngón" />
        <div className="mt-1 mb-4">
          <h1 className="text-xl font-bold">{drill.title}</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-400">{drill.focus}</p>
          <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-slate-500 dark:text-slate-400">
            <span>
              Chặng {stageNumber(drill.stage)}, nhịp {drill.time}, mục tiêu {drill.bpm} BPM
            </span>
            {drill.source && <span>Nguồn: {drill.source}</span>}
            {next && (
              <a href={href(`luyen-ngon/${next.id}`)} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                Bài tiếp: {next.title}
              </a>
            )}
          </p>
        </div>
        <DrillPlayer key={drill.id} drill={drill} />
      </div>
    );
  }

  const list = drills.filter((other) => other.stage === stage);
  const detail = (other: Drill) => {
    const record = records[other.id];
    const hands = other.rh && other.lh ? 'Hai tay' : other.rh ? 'Tay phải' : 'Tay trái';
    return [hands, `${other.bpm} BPM`, other.source, record && (record.bpm ? `sạch ở ${record.bpm} BPM` : `cao nhất ${record.best}%`)].filter(Boolean).join(' · ');
  };
  return (
    <div>
      <h1 className="text-2xl font-bold">Luyện ngón</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">{drills.length} bài ngắn, gồm trích đoạn Beyer, Czerny và các giai điệu quen thuộc. Bấm đúng nốt thì mới đi tiếp.</p>
      <label className="mt-5 flex items-center gap-3 text-sm font-medium">
        Chặng
        <select value={stage} onChange={(event) => setStage(event.target.value)} className={`${FIELD} min-w-0 flex-1 sm:max-w-md`}>
          {stages.map(({ id, title }) => (
            <option key={id} value={id}>
              {stageNumber(id)}. {title}
            </option>
          ))}
        </select>
      </label>
      <div className={`${CARD} mt-4 px-5 py-1`}>
        <LinkList items={list.map((other) => ({ to: `luyen-ngon/${other.id}`, title: other.title, detail: detail(other), done: records[other.id]?.best === 100 }))} />
      </div>
    </div>
  );
}

function RhythmRoom({ item }: { item: string | undefined }) {
  const pattern = findRhythm(item);
  const records = useStore(rhythmStore);
  if (pattern) {
    const next = rhythms[rhythms.indexOf(pattern) + 1];
    return (
      <div>
        <Back to="tiet-tau" label="Các bài tiết tấu" />
        <div className="mt-1 mb-4">
          <h1 className="text-xl font-bold">{pattern.title}</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-400">{pattern.focus}</p>
          {next && (
            <p className="mt-1 text-sm">
              <a href={href(`tiet-tau/${next.id}`)} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                Bài tiếp: {next.title}
              </a>
            </p>
          )}
        </div>
        <RhythmTrainer key={pattern.id} pattern={pattern} />
      </div>
    );
  }
  return (
    <div>
      <h1 className="text-2xl font-bold">Tiết tấu</h1>
      <p className="mt-2 mb-5 text-slate-600 dark:text-slate-400">Gõ theo nốt nhạc bằng phím Space, chạm màn hình hoặc một phím đàn bất kỳ. Mỗi lần gõ được chấm sớm hay trễ bao nhiêu mili giây.</p>
      <Metronome />
      {stages.map((stage) => {
        const list = rhythms.filter((rhythm) => rhythm.stage === stage.id);
        if (!list.length) return null;
        const codes = lessons.filter((lesson) => noteOfLesson(lesson).rhythms.some((id) => list.some((rhythm) => rhythm.id === id)));
        return (
          <section key={stage.id} className={`${CARD} mt-4 px-5 pt-5 pb-2`}>
            <h2 className="font-semibold">Chặng {stageNumber(stage.id)}</h2>
            {codes.length > 0 && <p className="text-sm text-slate-500 dark:text-slate-400">Dùng cho {codes.map(lessonNumber).join(', ')}</p>}
            <LinkList items={list.map((rhythm) => ({ to: `tiet-tau/${rhythm.id}`, title: rhythm.title, detail: `${rhythm.time}, ${rhythm.bpm} BPM${records[rhythm.id] ? `, cao nhất ${records[rhythm.id].best} điểm` : ''}`, done: (records[rhythm.id]?.best ?? 0) >= 90 }))} />
          </section>
        );
      })}
    </div>
  );
}

/** Nốt đang bấm hiện ngay trên khuông kép */
function FreePiano() {
  const pressed = [...usePressed()].sort((a, b) => a - b);
  const { noteNames } = useStore(settingsStore);
  const chord = (midis: number[]) => (midis.length ? `${midis.map(nameOf).join('+')}w` : 'Xw');
  const inRange = pressed.filter((midi) => midi >= 33 && midi <= 96);
  const score: Example = { rh: chord(inRange.filter((midi) => midi >= 60)), lh: chord(inRange.filter((midi) => midi < 60)), time: '4/4' };
  return (
    <div>
      <h1 className="text-2xl font-bold">Đàn tự do</h1>
      <p className="mt-2 hidden text-slate-600 sm:block dark:text-slate-400">
        Bấm chuột, chạm màn hình, dùng đàn MIDI hoặc bàn phím máy tính: hàng Z tới M là quãng tám Đô 3, hàng Q tới U là quãng tám Đô 4, phím đen ở hàng ngay trên.
      </p>
      <div className={`${CARD} my-4 p-4 sm:p-5`}>
        {/* Chừa sẵn chỗ cho nốt cao thấp để khung không nhảy khi bấm */}
        <div className="flex min-h-44 items-center sm:min-h-56">
          <Score kind="bare" score={score} size={window.innerWidth < 640 ? 10 : 12} label="Nốt đang bấm" />
        </div>
        <p className="min-h-7 text-center text-lg font-semibold" aria-live="polite">
          {pressed.map((midi) => noteLabel(nameOf(midi), noteNames)).join('  ')}
        </p>
      </div>
      <Metronome />
      <PianoDock />
    </div>
  );
}

