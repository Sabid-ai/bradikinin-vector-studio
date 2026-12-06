/**
 * S05 Rule 2 Detail (Act 2): Painterly wide dual-temperature establishing shot —
 * Warm dim tungsten cone from left meets cold moonlit slate-blue cone from right across oak planks,
 * washing the floor clean while isolating the thin black shadow strip underneath the bedframe.
 */
import React from 'react';
import { PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { BedsideLampFixture, CeilingFanSlices, DoorwayLightWedge, VolumetricCone } from '../atmosphere/VolumetricLamp';
import { MiloRig } from '../rigs/OrganicRig';
import { BedroomBackWall, BedroomMidProps } from './HouseArchitecture';
import type { SceneRenderProps } from './SceneTypes';

export const Scene05_Rule2_CrossingBeams: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);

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
          rainIntensity={0.78}
          curtainOpen={0.96}
          moonStrength={1.0}
          specularPools={[
            { x: ROOM_GEO.lamp.baseX + 115, width: 390, color: PALETTE.tungstenCore, opacity: 0.46 },
            { x: 1210, width: 420, color: PALETTE.moonCore, opacity: 0.46 },
            { x: ROOM_GEO.door.x + ROOM_GEO.door.w + 120, width: 150, color: PALETTE.moonCore, opacity: 0.30 },
          ]}
        />
      }
      plane2Volumetric={
        <>
          <CeilingFanSlices tSec={tSec} revPerSec={0.18} />
          <DoorwayLightWedge gapWidth={44} intensity={0.72} tSec={tSec} />
          <VolumetricCone
            id="s05-moon-cross"
            originX={ROOM_GEO.window.x + 110}
            originY={ROOM_GEO.window.y + 30}
            targetX={1120}
            targetY={ROOM_GEO.FLOOR_Y + 110}
            baseSpread={345}
            temperature="moon"
            intensity={0.96}
            tSec={tSec}
          />
          <DustMotes
            seed={505}
            tSec={tSec}
            beams={[
              { originX: ROOM_GEO.lamp.baseX, originY: ROOM_GEO.lamp.shadeBotY, targetX: ROOM_GEO.lamp.baseX + 85, targetY: ROOM_GEO.FLOOR_Y + 60, innerHalfWidth: 230, color: PALETTE.tungstenCore },
              { originX: ROOM_GEO.window.x + 110, originY: ROOM_GEO.window.y + 30, targetX: 1120, targetY: ROOM_GEO.FLOOR_Y + 60, innerHalfWidth: 245, color: PALETTE.moonSilverRim },
            ]}
          />
        </>
      }
      plane3Midground={
        <>
          <BedroomMidProps tSec={tSec} doorGapPx={44} lampOn lampIntensity={1.0} moonIntensity={1.0} />
          <BedsideLampFixture isOn intensity={1.0} tSec={tSec} chainSwingDeg={Math.sin(tSec * 0.8) * 1.2} id="s05-lamp" />
          {/* Milo resting right where the warm tungsten and cold moonlight overlap on the rug */}
          <MiloRig x={1070} y={ROOM_GEO.FLOOR_Y + 12} scale={1.05} alert={false} curledSleep={false} tSec={tSec} />
        </>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="headboard_left" />
          <FogLayer layer="front" tSec={tSec} opacity={0.06} />
        </>
      }
    />
  );
};
