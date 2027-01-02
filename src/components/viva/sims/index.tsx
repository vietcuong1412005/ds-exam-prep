import type { ComponentType } from 'react';
import type { VivaSim } from '../../../types/viva';
import { BearingSim } from './BearingSim';
import { FitSim } from './FitSim';
import { GearForceSim } from './GearForceSim';
import { GearTrainSim } from './GearTrainSim';
import { KeySim } from './KeySim';
import { LeverSim } from './LeverSim';
import { ModuleSim } from './ModuleSim';
import { OilSim } from './OilSim';
import { PowerSim } from './PowerSim';
import { RackSim } from './RackSim';
import { ShaftSim } from './ShaftSim';
import { UpDownSim } from './UpDownSim';

export const SIMS: Record<VivaSim, ComponentType> = {
  rack: RackSim,
  lever: LeverSim,
  updown: UpDownSim,
  power: PowerSim,
  train: GearTrainSim,
  module: ModuleSim,
  force: GearForceSim,
  shaft: ShaftSim,
  key: KeySim,
  bearing: BearingSim,
  oil: OilSim,
  fit: FitSim,
};
