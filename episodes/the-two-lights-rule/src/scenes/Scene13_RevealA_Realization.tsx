/**
 * S13 Reveal Scene A — The Quiet Realization (Act 5, ~16.5s):
 * Wide bedroom cutaway revealing the Unified Hidden Logic:
 * Both crossing cones wash the floor clean while pinning ONE pitch-black shape flat underneath the bedframe,
 * tying together clue_dog_gaze (Milo never looked at the door), clue_lamp_chain, and clue_two_lights!
 */
import React from 'react';
import { PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { BedsideLampFixture, CeilingFanSlices, DoorwayLightWedge, VolumetricCone } from '../atmosphere/VolumetricLamp';
import { smoothstep } from '../rigs/interpolation';
import { MiloRig } from '../rigs/OrganicRig';
import { BedroomBackWall, BedroomMidProps } from './HouseArchitecture';
import type { SceneRenderProps } from './SceneTypes';

export const Scene13_RevealA_Realization: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const impactTimes = sfxEvents.filter((s) => s.impact_physics).map((s) => s.local_sec);

  // Subtle reveal clarity pulses on each of the 3 clues as the narration connects them
  const dogPulse = smoothstep(5.0, 6.8, tSec) * (1 - smoothstep(9.0, 10.5, tSec));
  const chainPulse = smoothstep(7.8, 9.2, tSec) * (1 - smoothstep(11.8, 13.0, tSec));
  const underBedPulse = smoothstep(10.0, 13.5, tSec);

  return (
    <CameraRig
      move="lateral_dolly"
      tSec={tSec}
      durationSec={durationSec}
      joltX={phys.joltX}
      joltY={phys.joltY}
      crimsonWashOpacity={underBedPulse * 0.11}
      plane1Back={
        <BedroomBackWall
          tSec={tSec}
          rainIntensity={0.28}
          curtainOpen={0.96}
          moonStrength={1.0}
          underBedOpacity={0.98}
          specularPools={[
            { x: ROOM_GEO.lamp.baseX + 125, width: 410, color: PALETTE.tungstenCore, opacity: 0.48 },
            { x: 1205, width: 430, color: PALETTE.moonCore, opacity: 0.48 },
          ]}
        />
      }
      plane2Volumetric={
        <>
          <CeilingFanSlices tSec={tSec} revPerSec={0.16} />
          <DoorwayLightWedge gapWidth={40} intensity={0.55} tSec={tSec} />
          <VolumetricCone
            id="s13-moon-cross"
            originX={ROOM_GEO.window.x + 110}
            originY={ROOM_GEO.window.y + 30}
            targetX={1110}
            targetY={ROOM_GEO.FLOOR_Y + 115}
            baseSpread={360}
            temperature="moon"
            intensity={0.98}
            tSec={tSec}
          />
          <DustMotes
            seed={1313}
            tSec={tSec}
            impactTimes={impactTimes}
            beams={[
              { originX: ROOM_GEO.lamp.baseX, originY: ROOM_GEO.lamp.shadeBotY, targetX: ROOM_GEO.lamp.baseX + 95, targetY: ROOM_GEO.FLOOR_Y + 60, innerHalfWidth: 230, color: PALETTE.tungstenCore },
              { originX: ROOM_GEO.window.x + 110, originY: ROOM_GEO.window.y + 30, targetX: 1110, targetY: ROOM_GEO.FLOOR_Y + 60, innerHalfWidth: 245, color: PALETTE.moonSilverRim },
            ]}
          />
        </>
      }
      plane3Midground={
        <>
          <BedroomMidProps tSec={tSec} doorGapPx={40} lampOn lampIntensity={0.96} moonIntensity={1.0} />
          <BedsideLampFixture
            isOn
            intensity={0.96}
            chainSwingDeg={Math.sin(tSec * 2.1) * (4.5 + chainPulse * 6.5)}
            tSec={tSec}
            id="s13-lamp"
          />
          <MiloRig x={1085} y={ROOM_GEO.FLOOR_Y + 12} scale={1.12} alert showEyeGlint={dogPulse > 0.1} tSec={tSec} />

          {/* Subtle cinematic focus cue connecting Milo's gaze away from door toward under-bed shadow */}
          {dogPulse > 0.05 && (
            <line
              x1={1155}
              y1={ROOM_GEO.FLOOR_Y - 22}
              x2={1355}
              y2={ROOM_GEO.FLOOR_Y - 12}
              stroke={PALETTE.moonSilverRim}
              strokeWidth={1.5}
              strokeDasharray="6 8"
              opacity={dogPulse * 0.42}
            />
          )}

          {/* Subtle breathing pitch-black mass pinned flat inside the dark under-bed cavity */}
          <path
            d={`M 875 ${ROOM_GEO.FLOOR_Y + 2} Q 1070 ${ROOM_GEO.bed.underBedTopY + 16 - Math.sin(tSec * 2.2) * 5 - underBedPulse * 10} 1275 ${ROOM_GEO.FLOOR_Y + 2} Z`}
            fill={PALETTE.anomalyPitch}
            opacity={0.95}
          />
          {underBedPulse > 0.2 && (
            <line
              x1={875}
              y1={ROOM_GEO.bed.underBedTopY + 8}
              x2={1275}
              y2={ROOM_GEO.bed.underBedTopY + 8}
              stroke={PALETTE.crimsonWash}
              strokeWidth={1.6}
              opacity={underBedPulse * 0.45}
            />
          )}
        </>
      }
      plane4Foreground={<FogLayer layer="front" tSec={tSec} opacity={0.07} />}
    />
  );
};
