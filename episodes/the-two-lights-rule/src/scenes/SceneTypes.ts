import type { SfxEventRef } from '../atmosphere/AmbientMotion';

export interface SceneRenderProps {
  tSec: number;
  durationSec: number;
  sfxEvents: ReadonlyArray<SfxEventRef>;
  deadAirLocal?: [number, number];
}
