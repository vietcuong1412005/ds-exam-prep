import { useRef, type ComponentType } from 'react';
import { findEar, type Direction } from '../../lib/ear';
import { EarQuiz } from '../practice/EarQuiz';
import { ChordLab } from './ChordLab';
import { FindNotes } from './FindNotes';
import { GuideTones } from './GuideTones';
import { KeyChords } from './KeyChords';
import { LoopEar, LoopListen, OrderChords } from './Loops';
import { ModeSim } from './ModeSim';
import { BoxRun, CagedSim, Jam } from './NeckSims';
import type { SimProps } from './parts';
import { GridSim, SwingSim } from './RhythmSims';
import { HandSim, PatternSim } from './RightHand';
import { TritoneSub } from './TritoneSub';

function EarSim({ config: { items, need, direction }, onDone }: SimProps<{ items: string[]; need: number; direction?: Direction }>) {
  const right = useRef(0);
  return (
    <EarQuiz
      items={items.map(findEar)}
      direction={direction}
      onRight={() => {
        right.current += 1;
        if (right.current >= need) onDone();
      }}
    />
  );
}

/** Tên mô phỏng dùng trong data/path.json; scripts/validate-guitar.mjs kiểm tra config của từng loại */
const SIMS = {
  chord: ChordLab,
  key: KeyChords,
  find: FindNotes,
  loop: LoopListen,
  guess: LoopEar,
  order: OrderChords,
  mode: ModeSim,
  guide: GuideTones,
  sub: TritoneSub,
  hand: HandSim,
  pattern: PatternSim,
  caged: CagedSim,
  box: BoxRun,
  jam: Jam,
  grid: GridSim,
  swing: SwingSim,
  ear: EarSim,
};
export type SimKind = keyof typeof SIMS;

export function Sim({ kind, config, onDone }: { kind: SimKind; config: unknown; onDone: () => void }) {
  const Component = SIMS[kind] as ComponentType<SimProps<unknown>>;
  return <Component config={config} onDone={onDone} />;
}
