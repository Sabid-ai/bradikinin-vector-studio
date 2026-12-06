/**
 * S14 Reveal Scene B — The Visual Proof (Act 5, ~17.5s):
 * Slow dread push-in (1.00x -> 1.06x). Sparse narration lets the vector animation SHOW the truth:
 * Bedside tungsten filament begins stuttering and dimming (0.95 -> 0.52), shrinking the warm cone
 * as the softly feathered pitch-black anomaly peels upward off the dark strip under the bedframe!
 */
import React from 'react';
import { PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { BedsideLampFixture, VolumetricCone } from '../atmosphere/VolumetricLamp';
import { sampleLaggedPose, smoothstep } from '../rigs/interpolation';
import { AnomalyShadowRig, OrganicActor } from '../rigs/OrganicRig';
import { BedroomBackWall, BedroomMidProps } from './HouseArchitecture';
import { S14_POSES } from './scenePoses';
import type { SceneRenderProps } from './SceneTypes';

export const Scene14_RevealB_VisualProof: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const pose = sampleLaggedPose(S14_POSES.poses, tSec);
  const impactTimes = sfxEvents.filter((s) => s.impact_physics).map((s) => s.local_sec);

  // Dying tungsten bulb stutters gently and dims over the 17.5s push-in
  const dimProg = smoothstep(5.5, 16.5, tSec);
  const microStutter = tSec > 7.5 ? 0.08 * Math.sin(tSec * 29) * Math.sin(tSec * 7.3) : 0;
  const lampDip = Math.max(0.45, 0.96 - dimProg * 0.44 + microStutter);

  // As warm light shrinks, the anomaly peels slowly upward out of the under-bed strip!
  const anomalyRise = smoothstep(4.5, 16.2, tSec) * 0.78;

  return (
    <CameraRig
      move="slow_push"
      tSec={tSec}
      durationSec={durationSec}
      joltX={phys.joltX}
      joltY={phys.joltY}
      crimsonWashOpacity={0.05 + anomalyRise * 0.18}
      plane1Back={
        <BedroomBackWall
          tSec={tSec}
          rainIntensity={0.18}
          curtainOpen={0.98}
          moonStrength={1.0}
          underBedOpacity={0.98}
          specularPools={[
            { x: ROOM_GEO.lamp.baseX + 100, width: 340 * lampDip, color: PALETTE.tungstenCore, opacity: 0.44 * lampDip },
            { x: 1215, width: 410, color: PALETTE.moonCore, opacity: 0.46 },
          ]}
        />
      }
      plane2Volumetric={
        <>
          <VolumetricCone
            id="s14-moon"
            originX={ROOM_GEO.window.x + 110}
            originY={ROOM_GEO.window.y + 30}
            targetX={1135}
            targetY={ROOM_GEO.FLOOR_Y + 110}
            baseSpread={330}
            temperature="moon"
            intensity={0.95}
            tSec={tSec}
          />
          <DustMotes
            seed={1414}
            tSec={tSec}
            impactTimes={impactTimes}
            beams={[
              { originX: ROOM_GEO.lamp.baseX, originY: ROOM_GEO.lamp.shadeBotY, targetX: ROOM_GEO.lamp.baseX + 60, targetY: ROOM_GEO.FLOOR_Y + 40, innerHalfWidth: 195 * lampDip, color: PALETTE.tungstenCore },
              { originX: ROOM_GEO.window.x + 110, originY: ROOM_GEO.window.y + 30, targetX: 1135, targetY: ROOM_GEO.FLOOR_Y + 50, innerHalfWidth: 225, color: PALETTE.moonSilverRim },
            ]}
          />
        </>
      }
      plane3Midground={
        <>
          <BedroomMidProps tSec={tSec} doorGapPx={40} lampOn lampIntensity={lampDip} moonIntensity={1.0} />
          <BedsideLampFixture
            isOn
            intensity={0.96}
            electricalDip={lampDip}
            chainSwingDeg={Math.sin(tSec * 1.8) * 3.5 + phys.bulbSwingDeg * 0.5}
            tSec={tSec}
            id="s14-lamp"
          />
          <OrganicActor
            id="s14-survivor"
            pose={pose}
            scale={S14_POSES.actorScale}
            lightLevel={0.42 + lampDip * 0.45}
            warmth={0.62 * lampDip}
            rimSide={-1}
            lampX={ROOM_GEO.lamp.baseX}
            floorY={ROOM_GEO.FLOOR_Y}
            showFloorShadow={false}
            showEyeGlint={tSec > 10.0}
            tSec={tSec}
          />
          {/* Softly feathered pitch-black anomaly peeling upward beside the mattress! */}
          <AnomalyShadowRig
            id="s14-riser"
            baseX={1245}
            baseY={ROOM_GEO.FLOOR_Y + 6}
            riseProgress={anomalyRise}
            fingerSpread={1.1}
            showEyes={false}
            tSec={tSec}
          />
        </>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="bedpost_left" />
          <FogLayer layer="front" tSec={tSec} opacity={0.08} />
        </>
      }
    />
  );
};
