/**
 * S12 Mandatory False-Relief Breath (Act 4 Trough: tension 0.20):
 * 4:15 A.M. — rain eases into gentle mist, passing car headlights glide smoothly across the upper wall,
 * Milo lets out a slow sigh and curls peacefully to sleep on the rug, warm bedside lamp hums steady,
 * and survivor's shoulders visibly relax before the final 45-second reveal.
 */
import React from 'react';
import { PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import { computeAudioPhysics, PassingHeadlights } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { BedsideLampFixture, DoorwayLightWedge, VolumetricCone } from '../atmosphere/VolumetricLamp';
import { sampleLaggedPose, smoothstep } from '../rigs/interpolation';
import { MiloRig, OrganicActor } from '../rigs/OrganicRig';
import { BedroomBackWall, BedroomMidProps } from './HouseArchitecture';
import { S12_POSES } from './scenePoses';
import type { SceneRenderProps } from './SceneTypes';

export const Scene12_FalseRelief: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const pose = sampleLaggedPose(S12_POSES.poses, tSec);
  const rainMist = 0.65 - smoothstep(0, 10, tSec) * 0.42;
  const miloSleeping = tSec >= 14.0;

  return (
    <CameraRig
      move="lateral_dolly"
      tSec={tSec}
      durationSec={durationSec}
      joltX={phys.joltX}
      joltY={phys.joltY}
      plane1Back={
        <>
          <BedroomBackWall
            tSec={tSec}
            rainIntensity={rainMist}
            curtainOpen={0.96}
            moonStrength={0.85}
            underBedOpacity={0.78}
            specularPools={[
              { x: ROOM_GEO.lamp.baseX + 125, width: 410, color: PALETTE.tungstenCore, opacity: 0.50 },
              { x: 1210, width: 380, color: PALETTE.moonCore, opacity: 0.40 },
            ]}
          />
          {/* Passing car headlights gliding calmly across upper bedroom wall & crown molding */}
          <PassingHeadlights tSec={tSec} sweepStartSec={3.0} sweepDurationSec={8.2} />
        </>
      }
      plane2Volumetric={
        <>
          <DoorwayLightWedge gapWidth={40} intensity={0.60} tSec={tSec} />
          <VolumetricCone
            id="s12-moon-calm"
            originX={ROOM_GEO.window.x + 110}
            originY={ROOM_GEO.window.y + 30}
            targetX={1150}
            targetY={ROOM_GEO.FLOOR_Y + 110}
            baseSpread={330}
            temperature="moon"
            intensity={0.84}
            tSec={tSec}
          />
          <DustMotes
            seed={1212}
            tSec={tSec}
            beams={[
              { originX: ROOM_GEO.lamp.baseX, originY: ROOM_GEO.lamp.shadeBotY, targetX: ROOM_GEO.lamp.baseX + 90, targetY: ROOM_GEO.FLOOR_Y + 60, innerHalfWidth: 235, color: PALETTE.tungstenCore },
              { originX: ROOM_GEO.window.x + 110, originY: ROOM_GEO.window.y + 30, targetX: 1150, targetY: ROOM_GEO.FLOOR_Y + 60, innerHalfWidth: 210, color: PALETTE.moonSilverRim },
            ]}
          />
        </>
      }
      plane3Midground={
        <>
          <BedroomMidProps tSec={tSec} doorGapPx={40} lampOn lampIntensity={1.0} moonIntensity={0.85} />
          <BedsideLampFixture isOn intensity={1.0} tSec={tSec} chainSwingDeg={Math.sin(tSec * 0.5) * 0.6} id="s12-lamp" />
          <OrganicActor
            id="s12-survivor"
            pose={pose}
            scale={S12_POSES.actorScale}
            lightLevel={0.85}
            warmth={0.82}
            rimSide={-1}
            lampX={ROOM_GEO.lamp.baseX}
            floorY={ROOM_GEO.FLOOR_Y}
            showFloorShadow={false}
            tSec={tSec}
          />
          {/* Milo sighs softly and curls peacefully to sleep on the warm rug */}
          <MiloRig
            x={1085}
            y={ROOM_GEO.FLOOR_Y + 12}
            scale={1.1}
            alert={!miloSleeping}
            curledSleep={miloSleeping}
            tSec={tSec}
          />
        </>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="window_mullion_right" />
          <FogLayer layer="front" tSec={tSec} tint={PALETTE.tungstenWarm} opacity={0.05} />
        </>
      }
    />
  );
};
