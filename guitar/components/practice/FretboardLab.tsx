import { useEffect, useRef, useState } from 'react';
import { CARD, FIELD, Segmented } from '../../../src/components/layout/ui';
import { playNote, soundShape } from '../../lib/audio';
import { settingsStore, updateSettings, useStore } from '../../lib/storage';
import { bestRoot, cellsOf, chordLabel, FORM_IDS, formOffset, formShape, neckCells, pretty, QUALITIES, scaleBox, SCALES, spell, type Degree, type Form, type FormQuality, type ScaleId } from '../../lib/theory.js';
import { Transport, type Player } from '../../lib/transport';
import { Fretboard, sameCell, type Dot } from '../neck/Fretboard';
import { toneOf } from '../neck/tones';
import { DegreeChip, PlayButton } from '../sims/parts';
import { BpmControl } from './Bpm';

type Mode = 'chord' | 'scale';
type View = 'all' | Form;
const CHORDS: FormQuality[] = ['', 'm', '7', 'maj7', 'm7'];
const SCALE_IDS: ScaleId[] = ['major', 'minor', 'majorPent', 'minorPent', 'blues', 'majorBlues', 'dorian', 'mixolydian', 'lydian', 'phrygian', 'locrian'];
const TOP = 15;

/** Cần đàn tương tác: hợp âm theo năm hình CAGED, âm giai theo giọng, bấm đâu nghe đó */
export function FretboardLab() {
  const { label } = useStore(settingsStore);
  const [mode, setMode] = useState<Mode>('chord');
  const [pc, setPc] = useState(0);
  const [quality, setQuality] = useState<FormQuality>('');
  const [scale, setScale] = useState<ScaleId>('minorPent');
  const [view, setView] = useState<View>('all');
  const [bpm, setBpm] = useState(90);
  const [at, setAt] = useState<number | null>(null);
  const transport = useRef<Player | null>(null);
  useEffect(() => () => transport.current?.stop(), []);

  const degrees: Degree[] = mode === 'chord' ? QUALITIES[quality].degrees : SCALES[scale].degrees;
  const root = bestRoot(pc, degrees);
  const chord = root + quality;
  const everywhere = neckCells(root, degrees, 0, TOP);
  const shapes = (form: Form) => {
    const low = formOffset(form, root);
    return [low, low + 12].map((offset) => formShape(form, quality, offset)).filter((shape) => shape.every((fret) => fret === null || fret <= TOP));
  };
  // Hình CAGED đang chọn; hợp âm có thể gặp lại cùng hình ở 12 ngăn trên
  const shape = view !== 'all' && mode === 'chord' ? shapes(view) : [];
  const focus = view === 'all' ? everywhere : mode === 'chord' ? everywhere.filter((cell) => shape.some((frets) => cellsOf(frets).some((item) => sameCell(item, cell)))) : scaleBox(view, scale, root);
  const run = [...focus].sort((a, b) => a.midi - b.midi);
  // Cả cần đàn thì chỉ chạy một chỗ bấm cho mỗi cao độ
  const line = view === 'all' ? run.filter((cell, i) => i === 0 || run[i - 1].midi !== cell.midi).slice(0, degrees.length * 2 + 1) : run;
  const dots: Dot[] = everywhere.map((cell) => {
    const text = label === 'note' ? pretty(cell.note) : pretty(cell.degree);
    return { ...cell, label: text, tone: focus.some((item) => sameCell(item, cell)) ? toneOf(cell.degree) : 'ghost' };
  });
  const reveal = view === 'all' ? undefined : Math.round(run.reduce((sum, { fret }) => sum + fret, 0) / Math.max(1, run.length));

  const stop = () => transport.current?.stop();
  const play = () => {
    if (mode === 'chord' && view !== 'all') return soundShape(shape[0]);
    const list = [...line, ...line.slice(0, -1).reverse()];
    transport.current = new Transport({
      bpm,
      cue: (i) => (i < list.length ? { beat: i / 2, play: (when, beat) => playNote(list[i].midi, when, beat * 0.7, i % 2 ? 0.55 : 0.72) } : i === list.length ? { beat: i / 2 + 1 } : null),
      onCue: (_, i) => i < list.length && setAt(line.indexOf(list[i])),
      onStop: () => setAt(null),
    });
  };
  /** Đổi gì cũng dừng đoạn đang chạy, vì các nốt đã khác */
  const change = (apply: () => void) => {
    stop();
    apply();
  };
  const name = mode === 'chord' ? chordLabel(chord) : `${SCALES[scale].name} ${pretty(root)}`;

  return (
    <div className="space-y-4">
      <section className={`${CARD} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Segmented
            label="Xem"
            value={mode}
            options={[
              { value: 'chord', label: 'Hợp âm' },
              { value: 'scale', label: 'Âm giai' },
            ]}
            onChange={(value) => change(() => setMode(value))}
          />
          <div className="flex gap-2">
            <select aria-label="Giọng" value={pc} onChange={(event) => change(() => setPc(Number(event.target.value)))} className={`${FIELD} font-semibold`}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i}>
                  {pretty(bestRoot(i, degrees))}
                </option>
              ))}
            </select>
            {mode === 'chord' ? (
              <select aria-label="Loại hợp âm" value={quality} onChange={(event) => change(() => setQuality(event.target.value as FormQuality))} className={FIELD}>
                {CHORDS.map((id) => (
                  <option key={id} value={id}>
                    {id ? `${id} (${QUALITIES[id].name})` : 'Trưởng'}
                  </option>
                ))}
              </select>
            ) : (
              <select aria-label="Âm giai" value={scale} onChange={(event) => change(() => setScale(event.target.value as ScaleId))} className={FIELD}>
                {SCALE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {SCALES[id].name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <Segmented
            label="Nhãn"
            value={label}
            options={[
              { value: 'degree', label: '1 3 5' },
              { value: 'note', label: 'C E G' },
            ]}
            onChange={(value) => updateSettings({ label: value })}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Hình CAGED">
          {(['all', ...FORM_IDS] as View[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => change(() => setView(id))}
              className={`min-h-10 rounded-xl px-3.5 text-sm font-semibold transition ${view === id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700'}`}
            >
              {id === 'all' ? 'Cả cần đàn' : `Hình ${id}`}
            </button>
          ))}
        </div>
      </section>

      <section className={`${CARD} p-4 sm:p-5`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 className="text-2xl font-bold">
            {name}
            {view !== 'all' && <span className="ml-3 text-base font-medium text-slate-600 dark:text-slate-400">hình {view}</span>}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {degrees.map((degree) => (
              <DegreeChip key={degree} degree={degree} note={spell(root, degree)} />
            ))}
          </div>
        </div>
        <Fretboard dots={dots} active={at !== null && line[at] ? [line[at]] : []} to={TOP} reveal={reveal} label={`${name}${view === 'all' ? '' : `, hình ${view}`}`} />
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
          <PlayButton playing={at !== null} onPlay={play} onStop={stop} label={mode === 'chord' && view !== 'all' ? 'Gảy hợp âm' : 'Nghe lên xuống'} />
          {!(mode === 'chord' && view !== 'all') && (
            <BpmControl
              bpm={bpm}
              onChange={(next) => {
                setBpm(next);
                transport.current?.setBpm(next);
              }}
            />
          )}
        </div>
      </section>
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Bấm ô nào nghe nốt đó. Màu: gốc xanh chàm, bậc 3 vàng, bậc 5 xanh lá, bậc 7 đỏ.
        {mode === 'chord' && view !== 'all' && ` Nốt gốc của hình ${view} nằm ở dây ${view === 'D' ? 4 : view === 'C' || view === 'A' ? 5 : 6}.`}
      </p>
    </div>
  );
}
