import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { BUTTON, BUTTON_PRIMARY, CARD } from '../../../src/components/layout/ui';
import { heardTime } from '../../lib/audio';
import { isTyping, useNotePress } from '../../lib/input';
import { beatsPerMeasure, buildTimeline } from '../../lib/notation.js';
import { rhythmStore, settingsStore, updateSettings, useStore } from '../../lib/storage';
import { Transport, type Cue } from '../../lib/transport';
import type { RhythmPattern } from '../../types';
import { Score, type NoteState } from '../staff/Score';
import { BpmControl } from './Bpm';

interface Result {
  /** Độ lệch từng nốt tính bằng giây, null là không gõ */
  offsets: (number | null)[];
  extra: number;
  score: number;
}
type Phase = 'idle' | 'demo' | 'tapping';

const GOOD = 0.07;
/** Trong bài học, từ mức này là đủ để đi tiếp */
const PASS = 60;
const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

/** Gõ tiết tấu bằng phím Space, chạm màn hình hoặc một phím đàn bất kỳ */
export function RhythmTrainer({ pattern, onFinish }: { pattern: RhythmPattern; onFinish?: () => void }) {
  const [bpm, setBpm] = useState(pattern.bpm);
  const [counts, setCounts] = useState(true);
  const [phase, setPhase] = useState<Phase>('idle');
  const [beat, setBeat] = useState<number | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [hits, setHits] = useState<(number | null)[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [flash, setFlash] = useState(false);
  const transport = useRef<Transport | null>(null);
  const taps = useRef<number[]>([]);
  const { latency } = useStore(settingsStore);
  const record = useStore(rhythmStore)[pattern.id];

  const example = useMemo(() => ({ rh: pattern.part, time: pattern.time, pickup: pattern.pickup, counts }), [pattern, counts]);
  const { events, length, measureStarts } = useMemo(() => buildTimeline({ rh: pattern.part }), [pattern]);
  const onsets = useMemo(() => events.map((event) => event.beat), [events]);
  const full = beatsPerMeasure(pattern.time);
  const shift = pattern.pickup ? full - pattern.pickup : 0;

  useEffect(() => () => transport.current?.stop(), []);

  /** Nửa khoảng cách tới nốt gần nhất, tối đa 0,18 giây */
  const windowOf = useCallback(
    (i: number) => {
      const gap = Math.min(onsets[i + 1] - onsets[i] || 9, onsets[i] - onsets[i - 1] || 9);
      return Math.min(0.18, (gap * 60) / bpm / 2);
    },
    [onsets, bpm]
  );

  /** Ghép mỗi lần gõ với nốt gần nhất chưa có ai gõ */
  const judge = useCallback((): Result => {
    const offsets: (number | null)[] = onsets.map(() => null);
    let extra = 0;
    for (const time of taps.current) {
      let best = -1;
      let distance = Infinity;
      onsets.forEach((onset, i) => {
        const off = Math.abs(time - transport.current!.timeOf(onset));
        if (offsets[i] === null && off < distance && off <= windowOf(i)) {
          best = i;
          distance = off;
        }
      });
      if (best < 0) extra++;
      else offsets[best] = time - transport.current!.timeOf(onsets[best]);
    }
    const good = offsets.filter((off) => off !== null && Math.abs(off) <= GOOD).length;
    const near = offsets.filter((off) => off !== null && Math.abs(off) > GOOD).length;
    return { offsets, extra, score: Math.max(0, Math.round(((good + near * 0.5 - extra * 0.5) / onsets.length) * 100)) };
  }, [onsets, windowOf]);

  const start = (mode: 'demo' | 'tapping') => {
    const cues = new Map<number, Cue & { onset?: number }>();
    const at = (position: number) => {
      const key = Math.round(position * 960);
      if (!cues.has(key)) cues.set(key, { beat: position });
      return cues.get(key)!;
    };
    const strong = new Set(measureStarts.slice(pattern.pickup ? 1 : 0, -1));
    for (let i = -full - shift; i < length; i++) at(i).click = (i < 0 ? (i + shift + full) % full === 0 : strong.has(i)) ? 'strong' : 'beat';
    events.forEach((event, i) => {
      const cue = at(event.beat);
      cue.onset = i;
      if (mode === 'demo') cue.notes = [{ midi: 67, beats: event.notes[0].beats * 0.9 }];
    });
    // Chờ thêm nửa phách cho lần gõ cuối bị trễ
    at(length + 0.5);
    const list = [...cues.values()].sort((a, b) => a.beat - b.beat);
    taps.current = [];
    setHits([]);
    setResult(null);
    transport.current = new Transport({
      bpm,
      cue: (i) => list[i] ?? null,
      onCue: (_, i) => {
        const cue = list[i];
        if (cue.click) setBeat(cue.beat);
        if (cue.onset !== undefined) setActive(cue.onset);
      },
      onEnd: () => {
        if (mode !== 'tapping') return;
        const judged = judge();
        setResult(judged);
        setHits(judged.offsets);
        rhythmStore.set((all) => {
          const old = all[pattern.id];
          return judged.score > (old?.best ?? 0) || !old ? { ...all, [pattern.id]: { best: judged.score, bpm } } : all;
        });
        if (judged.score >= PASS) onFinish?.();
      },
      onStop: () => {
        setPhase('idle');
        setBeat(null);
        setActive(null);
      },
    });
    setPhase(mode);
  };

  const tap = useCallback(
    (timeStamp: number) => {
      if (phase !== 'tapping') return;
      const time = heardTime(timeStamp) - latency / 1000;
      // Gõ theo lúc đếm trước thì không tính
      if (time < transport.current!.timeOf(onsets[0]) - 0.25) return;
      taps.current.push(time);
      setHits(judge().offsets);
      setFlash(true);
      window.setTimeout(() => setFlash(false), 90);
    },
    [phase, latency, judge, onsets]
  );
  useNotePress(phase === 'tapping' ? (_, timeStamp) => tap(timeStamp) : null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || isTyping(event.target)) return;
      if (phase !== 'tapping') return;
      // Chặn cuộn trang và chặn bấm lại nút đang được chọn
      event.preventDefault();
      if (event.type === 'keydown' && !event.repeat) tap(event.timeStamp);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  }, [phase, tap]);

  const states = useMemo(() => {
    const map = new Map<string, NoteState>();
    events.forEach((event, i) => {
      const off = hits[i];
      const passed = result || (active !== null && i < active);
      const state: NoteState | null = phase === 'demo' ? (i === active ? 'now' : null) : off !== undefined && off !== null ? 'ok' : passed && phase !== 'idle' ? 'bad' : result ? 'bad' : i === active ? 'now' : null;
      if (state) for (const id of event.notes[0].ids) map.set(id, state);
    });
    return map;
  }, [events, hits, active, phase, result]);

  const countIn = beat !== null && beat < 0;
  const position = beat === null ? null : (((beat + shift) % full) + full) % full;
  const tapped = result?.offsets.filter((off): off is number => off !== null) ?? [];
  const middle = tapped.length ? median(tapped) * 1000 : 0;
  const spread = tapped.length ? median(tapped.map((off) => Math.abs(off * 1000 - middle))) : 0;

  return (
    <div className={`${CARD} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" className={`${BUTTON_PRIMARY} min-w-28`} onClick={() => (phase === 'tapping' ? transport.current?.stop() : start('tapping'))}>
          {phase === 'tapping' ? <Square className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          {phase === 'tapping' ? 'Dừng' : 'Bắt đầu gõ'}
        </button>
        <button type="button" className={BUTTON} onClick={() => (phase === 'demo' ? transport.current?.stop() : start('demo'))}>
          {phase === 'demo' ? 'Dừng' : 'Nghe mẫu'}
        </button>
        <BpmControl
          bpm={bpm}
          onChange={(next) => {
            // Đổi tốc độ giữa lượt gõ thì mốc chấm điểm không còn đúng
            if (phase === 'tapping') transport.current?.stop();
            else transport.current?.setBpm(next);
            setBpm(next);
          }}
        />
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={counts} onChange={(event) => setCounts(event.target.checked)} className="h-4 w-4 accent-indigo-600" />
          Hiện cách đếm
        </label>
      </div>

      <div className="my-4 sm:my-6">
        <Score kind="rhythm" score={example} size={11} states={states} label={`Tiết tấu ${pattern.title}`} />
      </div>

      <button
        type="button"
        onPointerDown={(event) => {
          if (phase !== 'tapping') return;
          event.preventDefault();
          tap(event.timeStamp);
        }}
        onClick={() => phase === 'idle' && start('tapping')}
        className={`sticky bottom-3 z-10 flex min-h-28 w-full touch-manipulation select-none flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed text-center transition-colors duration-75 ${
          flash ? 'border-indigo-600 bg-indigo-100 dark:bg-indigo-900' : 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-950'
        }`}
      >
        <span className="text-3xl font-bold tabular-nums">{position === null ? 'Space' : position + 1}</span>
        <span className="text-sm text-slate-600 dark:text-slate-400">
          {phase === 'idle' ? 'Bấm Bắt đầu, nghe đếm một ô rồi gõ phím Space hoặc chạm vào đây' : phase === 'demo' ? 'Đang đánh mẫu' : countIn ? 'Đếm trước, chuẩn bị' : 'Gõ theo từng nốt'}
        </span>
      </button>

      <div aria-live="polite" className="mt-4 space-y-2 text-sm">
        {result ? (
          <>
            <p>
              <strong className="font-semibold">{result.score} điểm.</strong> Gõ trúng {tapped.length}/{onsets.length} nốt
              {result.extra > 0 && `, thừa ${result.extra} lần`}
              {tapped.length > 0 && `. ${Math.abs(middle) < 15 ? 'Trung bình rất sát phách' : `Thường ${middle > 0 ? 'trễ' : 'sớm'} ${Math.round(Math.abs(middle))} ms`}`}.
            </p>
            {Math.abs(middle) > 55 && spread < 35 && tapped.length >= 5 && (
              <p>
                Bạn lệch đều nhau ở mọi nốt, có thể do loa hoặc tai nghe phát trễ.{' '}
                <button
                  type="button"
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  onClick={() => {
                    updateSettings({ latency: Math.round(latency + middle) });
                    setResult(null);
                    setHits([]);
                  }}
                >
                  Bù {Math.round(middle)} ms cho máy này
                </button>
              </p>
            )}
          </>
        ) : record ? (
          <p className="text-slate-600 dark:text-slate-400">
            Cao nhất {record.best} điểm ở {record.bpm} BPM.
          </p>
        ) : null}
      </div>
    </div>
  );
}
