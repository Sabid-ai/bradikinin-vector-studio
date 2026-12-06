/**
 * S02 Rule 1 (Act 2): Domestic medium — Silhouette leans toward cracked door, hesitates over dark oak planks,
 * then pulls bare feet safely back onto mattress under the blanket.
 */
import React from 'react';
import { PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { BedsideLampFixture, DoorwayLightWedge, VolumetricCone } from '../atmosphere/VolumetricLamp';
import { sampleLaggedPose } from '../rigs/interpolation';
import { OrganicActor } from '../rigs/OrganicRig';
import { BedroomBackWall, BedroomMidProps } from './HouseArchitecture';
import { S02_POSES } from './scenePoses';
import type { SceneRenderProps } from './SceneTypes';

export const Scene02_Rule1_DoorWedge: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const pose = sampleLaggedPose(S02_POSES.poses, tSec);
  const doorGap = 48 + Math.sin(tSec * 0.45) * 3;

  return (
    <CameraRig
      move="slow_push"
      tSec={tSec}
      durationSec={durationSec}
      joltX={phys.joltX}
      joltY={phys.joltY}
      plane1Back={
        <BedroomBackWall
          tSec={tSec}
          rainIntensity={0.85}
          curtainOpen={0.22}
          moonStrength={0.92}
          specularPools={[
            { x: ROOM_GEO.door.x + ROOM_GEO.door.w + 190, width: 230, color: PALETTE.moonCore, opacity: 0.46 },
            { x: ROOM_GEO.window.x + 60, width: 165, color: PALETTE.moonSlate, opacity: 0.25 },
          ]}
        />
      }
      plane2Volumetric={
        <>
          <DoorwayLightWedge gapWidth={doorGap} intensity={0.98} tSec={tSec} />
          <VolumetricCone
            id="s02-win-cone"
            originX={ROOM_GEO.window.x + 100}
            originY={ROOM_GEO.window.y + 30}
            targetX={ROOM_GEO.window.x - 190}
            targetY={ROOM_GEO.FLOOR_Y + 90}
            baseSpread={165}
            temperature="moon"
            intensity={0.62}
            tSec={tSec}
          />
          <DustMotes
            seed={202}
            tSec={tSec}
            beams={[
              { originX: ROOM_GEO.door.x + ROOM_GEO.door.w, originY: ROOM_GEO.door.y + 30, targetX: ROOM_GEO.door.x + ROOM_GEO.door.w + 290, targetY: ROOM_GEO.FLOOR_Y + 40, innerHalfWidth: 130, color: PALETTE.moonSilverRim },
            ]}
          />
        </>
      }
      plane3Midground={
        <>
          <BedroomMidProps tSec={tSec} doorGapPx={doorGap} lampOn={false} moonIntensity={0.92} />
          <BedsideLampFixture isOn={false} tSec={tSec} id="s02-lamp" />
          <OrganicActor
            id="s02-survivor"
            pose={pose}
            scale={S02_POSES.actorScale}
            lightLevel={0.48}
            warmth={0.1}
            rimSide={-1}
            lampX={ROOM_GEO.door.x + ROOM_GEO.door.w}
            floorY={ROOM_GEO.FLOOR_Y}
            showFloorShadow={false}
            tSec={tSec}
          />
        </>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="curtain_edge_right" />
          <FogLayer layer="front" tSec={tSec} opacity={0.07} />
        </>
      }
    />
  );
};
