import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { CARD, FIELD, Segmented } from '../../../src/components/layout/ui';
import { findSource, findStage, sources, stageNumber, stages } from '../../lib/course';
import { useNotePress } from '../../lib/input';
import { midiOf, nameOf, noteLabel } from '../../lib/music';
import { parsePitch } from '../../lib/notation.js';
import { navigate } from '../../lib/route';
import { readingStore, settingsStore, useStore } from '../../lib/storage';
import type { Clef, Example, SourceLesson } from '../../types';
import type { KeyMark } from '../keyboard/Keyboard';
import { PianoDock } from '../keyboard/PianoDock';
import { Score, type NoteState } from '../staff/Score';

interface PoolNote {
  clef: Clef;
  name: string;
  midi: number;
}
type Staff = 'both' | Clef;
type Count = '1' | '4' | '8';

interface Pool {
  notes: PoolNote[];
  keySig: number;
}

/** Đô giữa viết được ở cả hai khuông nên khuông kép luyện cả hai cách */
function poolOf(list: SourceLesson[], staff: Staff, keySig: number): Pool {
  const map = new Map<string, PoolNote>();
  for (const { practiceConfig } of list)
    for (const name of practiceConfig.notes) {
      const midi = midiOf(name);
      const clefs: Clef[] = practiceConfig.clef !== 'grand' ? [practiceConfig.clef] : midi === 60 ? ['treble', 'bass'] : [midi > 60 ? 'treble' : 'bass'];
      for (const clef of clefs) if (staff === 'both' || staff === clef) map.set(`${clef}:${name}`, { clef, name, midi });
    }
  return { notes: [...map.values()], keySig };
}

interface Round {
  notes: PoolNote[];
  index: number;
  /** Vị trí các nốt đã bấm sai hoặc đã xem đáp án */
  missed: number[];
  wrong: number | null;
  revealed: boolean;
  /** Lúc nốt hiện tại bắt đầu hiện */
  shownAt: number;
}
interface Session {
  ok: number;
  miss: number;
  ms: number;
}
const EMPTY: Session = { ok: 0, miss: 0, ms: 0 };

/** Nốt hay sai thì hỏi nhiều hơn; trong chuỗi thì ưu tiên nốt gần nhau để giống giai điệu */
function draw(pool: PoolNote[], count: number, previous: PoolNote | undefined): PoolNote[] {
  const stats = readingStore.get();
  const result: PoolNote[] = [];
  for (let i = 0; i < count; i++) {
    const last = result.at(-1) ?? previous;
    const weights = pool.map((note) => {
      if (pool.length > 1 && last && note.midi === last.midi) return 0;
      const { ok, miss } = stats[`${note.clef}:${note.name}`] ?? { ok: 0, miss: 0 };
      const need = 1 + (ok + miss ? (4 * miss) / (ok + miss) : 1);
      return count > 1 && last ? need / (1 + Math.abs(note.midi - last.midi) / 5) : need;
    });
    let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
    result.push(pool[Math.max(0, weights.findIndex((weight) => (roll -= weight) < 0))]);
  }
  return result;
}

const newRound = (pool: PoolNote[], count: number, previous?: PoolNote): Round => ({ notes: draw(pool, count, previous), index: 0, missed: [], wrong: null, revealed: false, shownAt: performance.now() });

function toScore(notes: PoolNote[], grand: boolean, clef: Clef, keySig: number): Example {
  const dur = notes.length === 1 ? 'w' : 'q';
  const part = (which: Clef | null) => {
    const words = notes.map((note) => (which === null || note.clef === which ? `${note.name}${dur}` : `X${dur}`));
    return notes.length === 8 ? `${words.slice(0, 4).join(' ')}|${words.slice(4).join(' ')}` : words.join(' ');
  };
  if (grand) return { rh: part('treble'), lh: part('bass'), time: '4/4', keySig };
  return clef === 'bass' ? { lh: part(null), time: '4/4', keySig } : { rh: part(null), time: '4/4', keySig };
}

/** Hai giọng có hóa biểu, lấy phạm vi nốt từ bài thang âm tương ứng */
const KEYS = [
  { id: 'sol-truong', label: 'Giọng Sol trưởng (có Fa thăng)', code: 'II-12', keySig: 1 },
  { id: 'fa-truong', label: 'Giọng Fa trưởng (có Si giáng)', code: 'II-20', keySig: -1 },
];
export const isReadingSource = (id: string) => Boolean(findStage(id)) || KEYS.some((key) => key.id === id);

/** source là mã chặng (m3) hoặc mã giọng (sol-truong) */
export function ReadingLab({ source }: { source: string }) {
  const key = KEYS.find(({ id }) => id === source);
  const list = useMemo(() => (key ? [findSource(key.code)] : sources.filter((item) => item.moduleId === source)), [key, source]);
  const clefs = new Set(list.flatMap(({ practiceConfig }) => (practiceConfig.clef === 'grand' ? ['treble', 'bass'] : [practiceConfig.clef])));
  const [staff, setStaff] = useState<Staff>('both');
  const [count, setCount] = useState<Count>('1');
  const grand = clefs.size === 2 && staff === 'both';
  const clef: Clef = staff === 'both' ? (clefs.has('treble') ? 'treble' : 'bass') : staff;
  const keySig = key?.keySig ?? 0;
  const pool = useMemo(() => poolOf(list, clefs.size === 2 ? staff : 'both', keySig), [list, staff, keySig, clefs.size]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 sm:mb-4 sm:gap-3">
        <select
          aria-label="Phạm vi nốt"
          value={source}
          onChange={(event) => navigate(`thi-tau/${event.target.value}`, { replace: true, keepScroll: true })}
          className={`${FIELD} min-w-0 flex-1 basis-64`}
        >
          {stages.map((stage) => (
            <option key={stage.id} value={stage.id}>
              Chặng {stageNumber(stage.id)}: {stage.title}
            </option>
          ))}
          {KEYS.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        {clefs.size === 2 && (
          <Segmented
            label="Khóa nhạc"
            value={staff}
            options={[
              { value: 'both', label: 'Hai khóa' },
              { value: 'treble', label: 'Sol' },
              { value: 'bass', label: 'Fa' },
            ]}
            onChange={setStaff}
          />
        )}
        <Segmented
          label="Số nốt mỗi lượt"
          value={count}
          options={[
            { value: '1', label: '1 nốt' },
            { value: '4', label: '4' },
            { value: '8', label: '8' },
          ]}
          onChange={setCount}
        />
      </div>
      <Trainer key={`${source}/${staff}/${count}`} pool={pool} count={Number(count)} grand={grand} clef={clef} />
    </div>
  );
}

function Trainer({ pool, count, grand, clef }: { pool: Pool; count: number; grand: boolean; clef: Clef }) {
  const [round, setRound] = useState(() => newRound(pool.notes, count));
  const [session, setSession] = useState(EMPTY);
  const latest = useRef(round);
  const timer = useRef(0);
  const { noteNames } = useStore(settingsStore);
  const stats = useStore(readingStore);
  const narrow = window.innerWidth < 640;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const update = (next: Round) => {
    latest.current = next;
    setRound(next);
  };

  /** Ghi một kết quả; mỗi nốt chỉ tính lần đầu */
  const save = (note: PoolNote, ok: boolean, ms: number) => {
    setSession((prev) => (ok ? { ok: prev.ok + 1, miss: prev.miss, ms: prev.ms + ms } : { ...prev, miss: prev.miss + 1 }));
    readingStore.set((all) => {
      const key = `${note.clef}:${note.name}`;
      const old = all[key] ?? EMPTY;
      return { ...all, [key]: ok ? { ok: old.ok + 1, miss: old.miss, ms: old.ms + ms } : { ...old, miss: old.miss + 1 } };
    });
  };

  const onPress = useCallback(
    (midi: number, timeStamp: number) => {
      const state = latest.current;
      const note = state.notes[state.index];
      if (!note) return;
      const first = !state.missed.includes(state.index);
      if (midi !== note.midi) {
        if (first) save(note, false, 0);
        update({ ...state, wrong: midi, missed: first ? [...state.missed, state.index] : state.missed });
        return;
      }
      // Rời đi uống nước rồi quay lại thì không tính vào tốc độ phản xạ
      if (first) save(note, true, Math.min(15000, timeStamp - state.shownAt));
      const index = state.index + 1;
      update({ ...state, index, wrong: null, revealed: false, shownAt: timeStamp });
      if (index === state.notes.length) timer.current = window.setTimeout(() => update(newRound(pool.notes, count, note)), count === 1 ? 260 : 500);
    },
    [pool, count]
  );
  useNotePress(onPress);

  const score = useMemo(() => toScore(round.notes, grand, clef, pool.keySig), [round.notes, grand, clef, pool.keySig]);
  const ids = round.notes.map((note, i) => `${grand ? (note.clef === 'treble' ? 'rh' : 'lh') : clef === 'bass' ? 'lh' : 'rh'}-${Math.floor(i / 4)}-${i % 4}`);
  const states = useMemo(() => {
    const map = new Map<string, NoteState>();
    ids.forEach((id, i) => {
      if (i < round.index) map.set(id, round.missed.includes(i) ? 'bad' : 'ok');
      else if (i === round.index) map.set(id, 'now');
    });
    return map;
    // ids tính lại từ round.notes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const target = round.notes[round.index];
  const marks = useMemo(() => {
    const map = new Map<number, KeyMark>();
    if (round.wrong !== null) map.set(round.wrong, { state: 'bad' });
    if (round.revealed && target) map.set(target.midi, { hand: target.clef === 'bass' ? 'lh' : 'rh' });
    return map;
  }, [round, target]);

  const answered = session.ok + session.miss;
  const weak = pool.notes
    .map((note) => ({ note, ...(stats[`${note.clef}:${note.name}`] ?? EMPTY) }))
    .filter(({ miss }) => miss > 0)
    .sort((a, b) => b.miss / (b.ok + b.miss) - a.miss / (a.ok + a.miss))
    .slice(0, 3);

  return (
    <>
      <div className={`${CARD} p-4 sm:p-5`}>
        <Score kind="bare" score={score} size={narrow ? 10 : count === 8 ? 11 : 13} states={states} label="Nốt cần đọc" />
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-t border-slate-100 pt-3 text-sm sm:gap-x-8 dark:border-slate-800">
          <Stat label="Đúng ngay" value={answered ? `${Math.round((session.ok / answered) * 100)}%` : '–'} />
          <Stat label="Phản xạ" value={session.ok ? `${(session.ms / session.ok / 1000).toFixed(1).replace('.', ',')} giây` : '–'} />
          <Stat label="Đã đọc" value={`${answered} nốt`} />
          {answered > 0 && (
            <button type="button" onClick={() => setSession(EMPTY)} className="ml-auto inline-flex min-h-9 items-center gap-1.5 font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              <RotateCcw className="h-4 w-4" aria-hidden />
              Đếm lại
            </button>
          )}
        </dl>
      </div>
      {weak.length > 0 && (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Hay nhầm: {weak.map(({ note }) => `${noteLabel(note.name, noteNames)} (khóa ${note.clef === 'treble' ? 'Sol' : 'Fa'})`).join(', ')}. Các nốt này được hỏi nhiều hơn.
        </p>
      )}
      <PianoDock marks={marks} low={Math.min(48, ...pool.notes.map((note) => (note.midi < 48 ? 41 : 48)))}>
        <p className={round.wrong !== null ? 'font-medium text-rose-700 dark:text-rose-400' : ''}>
          {round.wrong !== null && target
            ? wrongText(round.wrong, target, noteNames)
            : round.revealed && target
              ? `Đây là ${noteLabel(target.name, noteNames)}.`
              : 'Nhìn nốt tô sáng rồi bấm phím tương ứng.'}
        </p>
        {target && !round.revealed && (
          <button
            type="button"
            onClick={() => {
              if (!round.missed.includes(round.index)) save(target, false, 0);
              update({ ...latest.current, revealed: true, wrong: null, missed: [...new Set([...round.missed, round.index])] });
            }}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            <Eye className="h-4 w-4" aria-hidden />
            Xem đáp án
          </button>
        )}
      </PianoDock>
    </>
  );
}

function wrongText(midi: number, target: PoolNote, names: 'letter' | 'solfege') {
  const pressed = nameOf(midi);
  if (midi % 12 === target.midi % 12) return `Đúng tên ${noteLabel(target.name, names, false)} nhưng sai quãng tám. Hãy tìm phím ${midi > target.midi ? 'thấp' : 'cao'} hơn.`;
  const gap = parsePitch(target.name).step - parsePitch(pressed).step;
  return `Bạn bấm ${noteLabel(pressed, names)}. Nốt này ${gap === 0 ? 'khác ở dấu hóa' : gap > 0 ? 'cao hơn' : 'thấp hơn'}.`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-9 items-center gap-2">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
