/**
 * S07 Rule 3 Detail (Act 2): Tight silhouette study —
 * Narrator's hand begins an anticipation reach down toward Milo, halts inches short,
 * and pulls gently back onto the mattress while Milo holds his spot on the lit rug.
 */
import React from 'react';
import { PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { BedsideLampFixture, VolumetricCone } from '../atmosphere/VolumetricLamp';
import { sampleLaggedPose } from '../rigs/interpolation';
import { MiloRig, OrganicActor } from '../rigs/OrganicRig';
import { BedroomBackWall, BedroomMidProps } from './HouseArchitecture';
import { S07_POSES } from './scenePoses';
import type { SceneRenderProps } from './SceneTypes';

export const Scene07_Rule3_HoldHisSpot: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const pose = sampleLaggedPose(S07_POSES.poses, tSec);

  return (
    <CameraRig
      move="slow_push"
      tSec={tSec}
      durationSec={durationSec}
      joltX={phys.joltX}
      joltY={phys.joltY}
      plane1Back={
        <g transform="translate(-140, -65) scale(1.16)">
          <BedroomBackWall
            tSec={tSec}
            rainIntensity={0.68}
            curtainOpen={0.96}
            moonStrength={0.92}
            specularPools={[
              { x: ROOM_GEO.lamp.baseX + 140, width: 380, color: PALETTE.tungstenCore, opacity: 0.48 },
              { x: 1180, width: 350, color: PALETTE.moonCore, opacity: 0.42 },
            ]}
          />
        </g>
      }
      plane2Volumetric={
        <g transform="translate(-140, -65) scale(1.16)">
          <VolumetricCone
            id="s07-moon"
            originX={ROOM_GEO.window.x + 90}
            originY={ROOM_GEO.window.y + 30}
            targetX={1120}
            targetY={ROOM_GEO.FLOOR_Y + 90}
            baseSpread={310}
            temperature="moon"
            intensity={0.86}
            tSec={tSec}
          />
          <DustMotes
            seed={707}
            tSec={tSec}
            beams={[
              { originX: ROOM_GEO.lamp.baseX, originY: ROOM_GEO.lamp.shadeBotY, targetX: ROOM_GEO.lamp.baseX + 120, targetY: ROOM_GEO.FLOOR_Y + 40, innerHalfWidth: 230, color: PALETTE.tungstenCore },
            ]}
          />
        </g>
      }
      plane3Midground={
        <g transform="translate(-140, -65) scale(1.16)">
          <BedroomMidProps tSec={tSec} doorGapPx={44} lampOn lampIntensity={0.95} moonIntensity={0.9} />
          <BedsideLampFixture isOn intensity={0.95} tSec={tSec} id="s07-lamp" />
          <OrganicActor
            id="s07-survivor"
            pose={pose}
            scale={S07_POSES.actorScale}
            lightLevel={0.82}
            warmth={0.72}
            rimSide={-1}
            lampX={ROOM_GEO.lamp.baseX}
            floorY={ROOM_GEO.FLOOR_Y}
            showFloorShadow={false}
            tSec={tSec}
          />
          <MiloRig x={1105} y={ROOM_GEO.FLOOR_Y + 12} scale={1.25} alert showEyeGlint tSec={tSec} />
        </g>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="blanket_fold_left" />
          <FogLayer layer="front" tSec={tSec} opacity={0.07} />
        </>
      }
    />
  );
};
