import type { ComponentType } from 'react';
import { ChordBuilder, ChordMoves } from './Chords';
import { HandSim, MirrorSim } from './HandSim';
import { KeyHunt } from './KeyHunt';
import { BalanceSim, FormMap, PatternSim, ShapeSim } from './Listen';
import type { SimProps } from './parts';
import { ReadSim } from './ReadSim';
import { BeatGrid, MeasureFill, NoteMaker, PulseSim } from './Rhythm';
import { RouteSim } from './RouteSim';
import { ScaleBuilder } from './ScaleBuilder';
import { ScaleWalk } from './ScaleWalk';
import { StaffSim } from './StaffSim';
import { TouchSim } from './TouchSim';

/** Tên mô phỏng dùng trong data/path.json; scripts/validate-piano.mjs kiểm tra config của từng loại */
const SIMS = {
  keys: KeyHunt,
  staff: StaffSim,
  read: ReadSim,
  hand: HandSim,
  mirror: MirrorSim,
  walk: ScaleWalk,
  chord: ChordBuilder,
  moves: ChordMoves,
  fill: MeasureFill,
  pulse: PulseSim,
  grid: BeatGrid,
  length: NoteMaker,
  scale: ScaleBuilder,
  touch: TouchSim,
  pattern: PatternSim,
  form: FormMap,
  balance: BalanceSim,
  shape: ShapeSim,
  route: RouteSim,
};
export type SimKind = keyof typeof SIMS;

export function Sim({ kind, config, onDone }: { kind: SimKind; config: unknown; onDone: () => void }) {
  const Component = SIMS[kind] as ComponentType<SimProps<unknown>>;
  return <Component config={config} onDone={onDone} />;
}
