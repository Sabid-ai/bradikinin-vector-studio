/**
 * S06 Rule 3 — Emotional Pet Anchor (Act 2):
 * Old hound Milo wakes on the lit bedside rug, presses his warm back against the bedframe,
 * ignores the cracked door on the left, and stares silently across the room toward the dark wardrobe/under-bed strip!
 * Plants clue_dog_gaze.
 */
import React from 'react';
import { PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { BedsideLampFixture, DoorwayLightWedge, VolumetricCone } from '../atmosphere/VolumetricLamp';
import { MiloRig } from '../rigs/OrganicRig';
import { BedroomBackWall, BedroomMidProps } from './HouseArchitecture';
import type { SceneRenderProps } from './SceneTypes';

export const Scene06_Rule3_MiloAnchor: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const miloAlert = tSec >= 4.2;

  return (
    <CameraRig
      move="lateral_dolly"
      tSec={tSec}
      durationSec={durationSec}
      joltX={phys.joltX}
      joltY={phys.joltY}
      plane1Back={
        <BedroomBackWall
          tSec={tSec}
          rainIntensity={0.72}
          curtainOpen={0.96}
          moonStrength={0.95}
          specularPools={[
            { x: ROOM_GEO.lamp.baseX + 120, width: 370, color: PALETTE.tungstenCore, opacity: 0.45 },
            { x: 1210, width: 380, color: PALETTE.moonCore, opacity: 0.44 },
          ]}
        />
      }
      plane2Volumetric={
        <>
          <DoorwayLightWedge gapWidth={44} intensity={0.68} tSec={tSec} />
          <VolumetricCone
            id="s06-moon"
            originX={ROOM_GEO.window.x + 110}
            originY={ROOM_GEO.window.y + 30}
            targetX={1135}
            targetY={ROOM_GEO.FLOOR_Y + 110}
            baseSpread={330}
            temperature="moon"
            intensity={0.92}
            tSec={tSec}
          />
          <DustMotes
            seed={606}
            tSec={tSec}
            beams={[
              { originX: ROOM_GEO.lamp.baseX, originY: ROOM_GEO.lamp.shadeBotY, targetX: ROOM_GEO.lamp.baseX + 95, targetY: ROOM_GEO.FLOOR_Y + 60, innerHalfWidth: 220, color: PALETTE.tungstenCore },
              { originX: ROOM_GEO.window.x + 110, originY: ROOM_GEO.window.y + 30, targetX: 1135, targetY: ROOM_GEO.FLOOR_Y + 60, innerHalfWidth: 220, color: PALETTE.moonSilverRim },
            ]}
          />
        </>
      }
      plane3Midground={
        <>
          <BedroomMidProps tSec={tSec} doorGapPx={44} lampOn lampIntensity={0.96} moonIntensity={0.95} />
          <BedsideLampFixture isOn intensity={0.96} tSec={tSec} id="s06-lamp" />
          {/* Milo prominently centered in the overlapping golden-blue rug patch, staring RIGHT toward wardrobe/under-bed */}
          <MiloRig
            x={1085}
            y={ROOM_GEO.FLOOR_Y + 14}
            scale={1.32}
            alert={miloAlert}
            curledSleep={false}
            showEyeGlint={miloAlert}
            tSec={tSec}
          />
        </>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="bedpost_right" />
          <FogLayer layer="front" tSec={tSec} opacity={0.07} />
        </>
      }
    />
  );
};
