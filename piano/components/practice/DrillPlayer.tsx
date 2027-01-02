import { useCallback, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, Square } from 'lucide-react';
import { BUTTON, CARD, Segmented } from '../../../src/components/layout/ui';
import { useNotePress } from '../../lib/input';
import { buildTimeline, type Hands } from '../../lib/notation.js';
import { midiOf, nameOf, noteLabel } from '../../lib/music';
import { drillStore, settingsStore, updateSettings, useStore } from '../../lib/storage';
import type { Drill } from '../../types';
import type { KeyMark } from '../keyboard/Keyboard';
import { PianoDock } from '../keyboard/PianoDock';
import { Score, type NoteState } from '../staff/Score';
import { BpmControl } from './Bpm';
import { FallingNotes } from './FallingNotes';
import { useScorePlayer } from './useScorePlayer';

interface Attempt {
  /** Nhóm nốt đang chờ bấm */
  index: number;
  /** Phím của nhóm hiện tại đã bấm đúng */
  hit: number[];
  /** Các nhóm đã có lần bấm sai */
  missed: number[];
  wrong: number | null;
  startedAt: number;
  endedAt: number;
}
const FRESH: Attempt = { index: 0, hit: [], missed: [], wrong: null, startedAt: 0, endedAt: 0 };

/** Luyện một bài: bấm đúng nốt mới đi tiếp, hoặc nghe mẫu có tô sáng */
export function DrillPlayer({ drill, onFinish }: { drill: Drill; onFinish?: () => void }) {
  const both = Boolean(drill.rh && drill.lh);
  const [hands, setHands] = useState<Hands>('both');
  const [bpm, setBpm] = useState(drill.bpm);
  const [click, setClick] = useState(true);
  const [attempt, setAttempt] = useState(FRESH);
  const latest = useRef(FRESH);
  const { noteNames, view } = useStore(settingsStore);
  const record = useStore(drillStore)[drill.id];
  const player = useScorePlayer(drill);

  const { events } = useMemo(() => buildTimeline(drill, hands), [drill, hands]);
  const lowest = useMemo(() => Math.min(...buildTimeline(drill).events.flatMap((event) => event.notes.map((note) => midiOf(note.name)))), [drill]);
  const finished = attempt.index >= events.length;
  const current = finished ? null : events[attempt.index];

  const update = (next: Attempt) => {
    latest.current = next;
    setAttempt(next);
  };
  const reset = () => update(FRESH);

  const onPress = useCallback(
    (midi: number, timeStamp: number) => {
      let state = latest.current;
      // Xong bài thì bấm nốt đầu là bắt đầu lượt mới
      if (state.index >= events.length) state = FRESH;
      const wanted = events[state.index].notes.map((note) => note.midi);
      if (!wanted.includes(midi)) {
        if (latest.current.index >= events.length) return;
        const missed = state.missed.includes(state.index) ? state.missed : [...state.missed, state.index];
        latest.current = { ...state, wrong: midi, missed };
      } else if (!state.hit.includes(midi)) {
        const hit = [...state.hit, midi];
        const started = state.startedAt || timeStamp;
        if (new Set(wanted).size > hit.length) latest.current = { ...state, hit, wrong: null, startedAt: started };
        else {
          const index = state.index + 1;
          latest.current = { ...state, index, hit: [], wrong: null, startedAt: started, endedAt: timeStamp };
          if (index >= events.length) {
            const clean = state.missed.length === 0;
            const accuracy = Math.round((1 - state.missed.length / events.length) * 100);
            const reached = tempoOf(latest.current, events[0].beat, events.at(-1)!.beat);
            drillStore.set((all) => {
              const old = all[drill.id];
              const best = clean && reached ? Math.min(160, Math.max(old?.bpm ?? 40, reached)) : old?.bpm;
              return { ...all, [drill.id]: { streak: clean ? (old?.streak ?? 0) + 1 : 0, best: Math.max(old?.best ?? 0, accuracy), ...(best ? { bpm: best } : {}) } };
            });
          }
        }
      }
      setAttempt(latest.current);
      if (latest.current.index >= events.length) onFinish?.();
    },
    [events, drill.id, onFinish]
  );
  useNotePress(player.playing ? null : onPress);

  const states = useMemo(() => {
    const map = new Map<string, NoteState>();
    if (player.playing) {
      for (const note of player.event?.notes ?? []) for (const id of note.ids) map.set(id, 'now');
      return map;
    }
    // Bài có dấu nhắc lại: lượt hai tô lại từ đầu
    const pass = drill.repeat && attempt.index >= events.length / 2 ? events.length / 2 : 0;
    for (let i = pass; i < Math.min(attempt.index, events.length); i++)
      for (const note of events[i].notes) for (const id of note.ids) map.set(id, attempt.missed.includes(i) ? 'bad' : 'ok');
    for (const note of current?.notes ?? []) for (const id of note.ids) map.set(id, 'now');
    return map;
  }, [player.playing, player.event, attempt, events, current, finished, drill.repeat]);

  const marks = useMemo(() => {
    const map = new Map<number, KeyMark>();
    const event = player.playing ? player.event : current;
    for (const note of event?.notes ?? []) if (player.playing || !attempt.hit.includes(note.midi)) map.set(note.midi, { hand: note.hand, finger: note.finger });
    if (!player.playing && attempt.wrong !== null) map.set(attempt.wrong, { state: 'bad' });
    return map;
  }, [player.playing, player.event, current, attempt]);

  const accuracy = events.length ? Math.round((1 - attempt.missed.length / events.length) * 100) : 0;
  const tempo = finished ? tempoOf(attempt, events[0].beat, events.at(-1)!.beat) : null;
  const streak = record?.streak ?? 0;

  return (
    <div>
      <div className={`${CARD} p-4 sm:p-5`}>
        <div className={`flex flex-wrap items-center gap-3 ${view === 'score' ? 'mb-4' : ''}`}>
          <Segmented
            label="Cách xem"
            value={view}
            options={[
              { value: 'fall', label: 'Nốt rơi' },
              { value: 'score', label: 'Bản nhạc' },
            ]}
            onChange={(value) => updateSettings({ view: value })}
          />
          {both && (
            <Segmented
              label="Chọn tay"
              value={hands}
              options={[
                { value: 'rh', label: 'Tay phải' },
                { value: 'lh', label: 'Tay trái' },
                { value: 'both', label: 'Hai tay' },
              ]}
              onChange={(value) => {
                player.stop();
                setHands(value);
                reset();
              }}
            />
          )}
          <button type="button" className={BUTTON} onClick={() => (player.playing ? player.stop() : player.play({ bpm, hands, click }))}>
            {player.playing ? <Square className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
            {player.playing ? 'Dừng' : 'Nghe mẫu'}
          </button>
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={click} onChange={(event) => setClick(event.target.checked)} className="h-4 w-4 accent-indigo-600" />
            Gõ nhịp
          </label>
          <BpmControl
            bpm={bpm}
            onChange={(next) => {
              setBpm(next);
              player.setBpm(next);
            }}
          />
        </div>

        {view === 'score' && <Score score={drill} states={states} label={`Bản nhạc ${drill.title}`} />}
      </div>
      <PianoDock
        marks={marks}
        low={lowOctave(lowest)}
        above={
          view === 'fall'
            ? (geometry) => <FallingNotes key={`${drill.id}${hands}`} geometry={geometry} events={events} index={attempt.index} missed={attempt.missed} playing={player.playing} beatNow={player.beatNow} />
            : undefined
        }
      >
        {player.playing ? (
          <p>Đang đánh mẫu ở {bpm} BPM.</p>
        ) : finished ? (
          <p>
            <strong className="font-semibold">{attempt.missed.length ? `Đúng ${accuracy}%, vấp ${attempt.missed.length} chỗ tô đỏ.` : 'Sạch, không sai nốt nào.'}</strong>{' '}
            {tempo && `Tốc độ khoảng ${tempo} BPM, mục tiêu ${drill.bpm}. `}
            {!attempt.missed.length && streak >= 3 ? `Đã sạch ${streak} lần liền, hãy tăng thêm 5 BPM.` : 'Bấm lại nốt đầu để đánh lượt nữa.'}
          </p>
        ) : attempt.wrong !== null ? (
          <p className="font-medium text-rose-700 dark:text-rose-400">
            Bạn bấm {noteLabel(nameOf(attempt.wrong), noteNames)}, cần {current!.notes.map((note) => noteLabel(note.name, noteNames)).join(', ')}.
          </p>
        ) : attempt.index === 0 ? (
          <p>Bấm nốt tô sáng trên đàn. Đúng nốt thì mới sang nốt sau.</p>
        ) : (
          <p className="tabular-nums">
            Nốt {attempt.index + 1}/{events.length}
            {attempt.missed.length > 0 && `, vấp ${attempt.missed.length}`}
          </p>
        )}
        {attempt.index > 0 && !player.playing && (
          <button type="button" onClick={reset} className="inline-flex min-h-9 shrink-0 items-center gap-1.5 font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            <RotateCcw className="h-4 w-4" aria-hidden />
            Đánh lại
          </button>
        )}
      </PianoDock>
    </div>
  );
}

/** Tốc độ thật của lượt vừa đánh, tính từ nốt đầu tới nốt cuối */
function tempoOf({ startedAt, endedAt }: Attempt, from: number, to: number) {
  const seconds = (endedAt - startedAt) / 1000;
  return seconds > 0 && to > from ? Math.round(((to - from) * 60) / seconds) : null;
}

/** Bài xuống dưới Đô 3 thì mở rộng đàn xuống thêm vừa đủ: Fa 2 hoặc Đô 2 */
const lowOctave = (midi: number) => (midi >= 48 ? 48 : midi >= 41 ? 41 : 33);
