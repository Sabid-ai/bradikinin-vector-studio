/**
 * EpisodeComposition.tsx — Master 16:9 (1920x1080, 30fps) Timeline
 * Drives all 15 scenes straight from script.json with crisp 12-frame (0.40s) smooth dark-breath transitions.
 * Frame 0 begins already in motion (zero fade from black at cold open!).
 */
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import scriptData from '../script.json';
import { CANVAS, PALETTE } from './HOUSE_BIBLE';
import { LetterboxOverlay, type CaptionCue } from './atmosphere/LetterboxCaption';
import { Scene01_ColdOpen } from './scenes/Scene01_ColdOpen';
import { Scene02_Rule1_DoorWedge } from './scenes/Scene02_Rule1_DoorWedge';
import { Scene03_Rule1_FloorStrip } from './scenes/Scene03_Rule1_FloorStrip';
import { Scene04_Rule2_WaitWhat } from './scenes/Scene04_Rule2_WaitWhat';
import { Scene05_Rule2_CrossingBeams } from './scenes/Scene05_Rule2_CrossingBeams';
import { Scene06_Rule3_MiloAnchor } from './scenes/Scene06_Rule3_MiloAnchor';
import { Scene07_Rule3_HoldHisSpot } from './scenes/Scene07_Rule3_HoldHisSpot';
import { Scene08_Rule4_ThirdStair } from './scenes/Scene08_Rule4_ThirdStair';
import { Scene09_Rule4_LampChain } from './scenes/Scene09_Rule4_LampChain';
import { Scene10_Rule5_UnderBed } from './scenes/Scene10_Rule5_UnderBed';
import { Scene11_MidTurn_Slip } from './scenes/Scene11_MidTurn_Slip';
import { Scene12_FalseRelief } from './scenes/Scene12_FalseRelief';
import { Scene13_RevealA_Realization } from './scenes/Scene13_RevealA_Realization';
import { Scene14_RevealB_VisualProof } from './scenes/Scene14_RevealB_VisualProof';
import { Scene15_RevealC_LastClick } from './scenes/Scene15_RevealC_LastClick';
import type { SceneRenderProps } from './scenes/SceneTypes';

const SCENE_MAP: Record<string, React.FC<SceneRenderProps>> = {
  Scene01_ColdOpen,
  Scene02_Rule1_DoorWedge,
  Scene03_Rule1_FloorStrip,
  Scene04_Rule2_WaitWhat,
  Scene05_Rule2_CrossingBeams,
  Scene06_Rule3_MiloAnchor,
  Scene07_Rule3_HoldHisSpot,
  Scene08_Rule4_ThirdStair,
  Scene09_Rule4_LampChain,
  Scene10_Rule5_UnderBed,
  Scene11_MidTurn_Slip,
  Scene12_FalseRelief,
  Scene13_RevealA_Realization,
  Scene14_RevealB_VisualProof,
  Scene15_RevealC_LastClick,
};

const TRANSITION_FRAMES = 12; // 0.40s crisp dark-breath transition (inside 10-15f spec)

export const EpisodeComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scenes = scriptData.scenes;
  const activeIdx = Math.max(
    0,
    scenes.findIndex((s) => frame >= s.start_frame && frame < s.start_frame + s.duration_frames)
  );
  const scene = scenes[activeIdx] ?? scenes[scenes.length - 1];
  const localFrame = Math.max(0, frame - scene.start_frame);
  const tSec = localFrame / fps;

  // Snappy 12-frame dark-breath transitions between scenes (zero fade-in at Scene 01 Frame 0!)
  let fadeOp = 0;
  if (activeIdx > 0 && localFrame < TRANSITION_FRAMES / 2) {
    fadeOp = 1 - localFrame / (TRANSITION_FRAMES / 2);
  } else if (activeIdx < scenes.length - 1 && localFrame > scene.duration_frames - TRANSITION_FRAMES / 2) {
    fadeOp = (localFrame - (scene.duration_frames - TRANSITION_FRAMES / 2)) / (TRANSITION_FRAMES / 2);
  }
  fadeOp = Math.max(0, Math.min(1, fadeOp)) * 0.92;

  // Active word-aligned caption cue
  const activeCaption: CaptionCue | null =
    (scene.captions as CaptionCue[]).find(
      (c) => tSec >= c.local_start_sec && tSec <= c.local_end_sec
    ) ?? null;

  const SceneComponent = SCENE_MAP[scene.component] ?? Scene01_ColdOpen;
  const daStart = (scene as { dead_air_local_start_sec?: number }).dead_air_local_start_sec;
  const daEnd = (scene as { dead_air_local_end_sec?: number }).dead_air_local_end_sec;

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.nightVoid }}>
      <svg
        width={CANVAS.WIDTH}
        height={CANVAS.HEIGHT}
        viewBox={`0 0 ${CANVAS.WIDTH} ${CANVAS.HEIGHT}`}
        style={{ display: 'block' }}
      >
        <SceneComponent
          tSec={tSec}
          durationSec={scene.duration_sec}
          sfxEvents={scene.sfx}
          deadAirLocal={daStart !== undefined && daEnd !== undefined ? [daStart, daEnd] : undefined}
        />
      </svg>
      <LetterboxOverlay
        frame={frame}
        activeCaption={activeCaption}
        sceneTimeSec={tSec}
        sceneFadeOpacity={fadeOp}
      />
    </AbsoluteFill>
  );
};
