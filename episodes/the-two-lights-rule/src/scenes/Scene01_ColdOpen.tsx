/**
 * S01 Cold Open (Act 1): Zero-dead-time open — already in motion at Frame 0!
 * Rain taps glass as cracked bedroom door widens silently across 2.5D oak floorboards.
 */
import React from 'react';
import { PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { BedsideLampFixture, DoorwayLightWedge, VolumetricCone } from '../atmosphere/VolumetricLamp';
import { clamp, smoothstep } from '../rigs/interpolation';
import { BedroomBackWall, BedroomMidProps } from './HouseArchitecture';
import type { SceneRenderProps } from './SceneTypes';

export const Scene01_ColdOpen: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  // Frame 0 starts ALREADY shifting! Door gap widens from 18px -> 54px smoothly
  const doorGap = 18 + smoothstep(0.0, 14.0, tSec) * 36 + Math.sin(tSec * 0.8) * 1.2;
  const impactTimes = sfxEvents.filter((s) => s.impact_physics).map((s) => s.local_sec);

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
          rainIntensity={0.95}
          curtainOpen={0.18}
          moonStrength={0.95}
          specularPools={[
            { x: ROOM_GEO.door.x + ROOM_GEO.door.w + 180, width: 120 + doorGap * 2.4, color: PALETTE.moonCore, opacity: 0.44 },
            { x: ROOM_GEO.window.x + 80, width: 140, color: PALETTE.moonSlate, opacity: 0.24 },
          ]}
        />
      }
      plane2Volumetric={
        <>
          <DoorwayLightWedge gapWidth={doorGap} intensity={0.95} tSec={tSec} />
          <VolumetricCone
            id="s01-window-sliver"
            originX={ROOM_GEO.window.x + 110}
            originY={ROOM_GEO.window.y + 40}
            targetX={ROOM_GEO.window.x - 160}
            targetY={ROOM_GEO.FLOOR_Y + 90}
            baseSpread={145}
            temperature="moon"
            intensity={0.55}
            tSec={tSec}
          />
          <DustMotes
            seed={101}
            tSec={tSec}
            impactTimes={impactTimes}
            beams={[
              { originX: ROOM_GEO.door.x + ROOM_GEO.door.w, originY: ROOM_GEO.door.y + 40, targetX: ROOM_GEO.door.x + ROOM_GEO.door.w + 260, targetY: ROOM_GEO.FLOOR_Y + 50, innerHalfWidth: 110, color: PALETTE.moonSilverRim },
              { originX: ROOM_GEO.window.x + 110, originY: ROOM_GEO.window.y + 40, targetX: ROOM_GEO.window.x - 140, targetY: ROOM_GEO.FLOOR_Y + 50, innerHalfWidth: 115, color: PALETTE.moonCore },
            ]}
          />
        </>
      }
      plane3Midground={
        <>
          <BedroomMidProps tSec={tSec} doorGapPx={doorGap} lampOn={false} moonIntensity={0.95} />
          <BedsideLampFixture isOn={false} tSec={tSec} chainSwingDeg={phys.bulbSwingDeg * 0.4} id="s01-lamp" />
          {/* Sleeping silhouette slowly lifting head on pillow */}
          <g transform={`translate(0, ${(-smoothstep(0.0, 4.5, tSec) * 14).toFixed(1)})`}>
            <ellipse cx={918} cy={636} rx={24} ry={21} fill={PALETTE.actorShadow} stroke={PALETTE.moonSilverRim} strokeWidth={1.6} opacity={0.9} />
            <path d="M 936 648 Q 1030 622 1175 654 L 1175 668 L 936 668 Z" fill={PALETTE.actorShadow} opacity={0.85} />
          </g>
          {/* Subtle quiet clock glow on nightstand: 2:47 */}
          <rect x={706} y={626} width={38} height={16} rx={2} fill={PALETTE.nightVoid} stroke={PALETTE.moonSlate} strokeWidth={1} />
          <circle cx={725} cy={634} r={2} fill={PALETTE.moonCore} opacity={0.5 + 0.4 * Math.sin(tSec * 3.14)} />
        </>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="bedpost_left" />
          <FogLayer layer="front" tSec={tSec} opacity={0.08 + clamp(tSec / 40, 0, 0.04)} />
        </>
      }
    />
  );
};
