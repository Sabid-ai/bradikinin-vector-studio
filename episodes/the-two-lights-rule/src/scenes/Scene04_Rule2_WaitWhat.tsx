/**
 * S04 Rule 2 — "Wait, What?" Rule (Act 2):
 * Exact 0px IK Hand-to-Prop Lock turns bedside tungsten lamp ON at t=4.0s, then curtains slide wide open at t=7.8s.
 * Plants clue_two_lights AND Unspoken Rewatch Easter Egg: 4 pitch-black shadow fingers peek beneath wardrobe (0.8..4.0s)
 * and silently pull back the instant warm tungsten light hits the floorboards!
 */
import React from 'react';
import { PALETTE, ROOM_GEO, SCENE_BOUNDS } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { BedsideLampFixture, DoorwayLightWedge, VolumetricCone } from '../atmosphere/VolumetricLamp';
import { dampedSpring, sampleLaggedPose, smoothstep } from '../rigs/interpolation';
import { OrganicActor } from '../rigs/OrganicRig';
import { BedroomBackWall, BedroomMidProps } from './HouseArchitecture';
import { S04_POSES } from './scenePoses';
import type { SceneRenderProps } from './SceneTypes';

export const Scene04_Rule2_WaitWhat: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const pose = sampleLaggedPose(S04_POSES.poses, tSec);

  // Lamp clicks ON right at t=4.0s (synced with s04_lamp_click SFX & IK pull-chain contact!)
  const lampOn = tSec >= 4.0;
  const lampWarmup = lampOn ? smoothstep(4.0, 4.35, tSec) : 0;
  const chainSwing = dampedSpring(tSec, 4.0, 14, 1.3, 0.85);

  // Curtains slide wide open from t=7.8s -> 11.2s (synced with s04_curtain_open SFX!)
  const curtainOpen = 0.16 + smoothstep(7.8, 11.2, tSec) * 0.80;

  // UNSPOKEN REWATCH EASTER EGG: fingers slowly peek out beneath wardrobe at 0.5..3.95s, then whip back at 4.0..4.35s!
  const easterEggPeek =
    tSec < 4.0
      ? smoothstep(0.6, 3.2, tSec)
      : 1 - smoothstep(4.0, 4.38, tSec);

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
          rainIntensity={0.82}
          curtainOpen={curtainOpen}
          moonStrength={0.95}
          specularPools={[
            { x: ROOM_GEO.door.x + ROOM_GEO.door.w + 150, width: 175, color: PALETTE.moonCore, opacity: 0.36 },
            ...(lampOn ? [{ x: ROOM_GEO.lamp.baseX + 75, width: 320, color: PALETTE.tungstenCore, opacity: 0.42 * lampWarmup }] : []),
            { x: ROOM_GEO.window.x - 160, width: 180 + curtainOpen * 260, color: PALETTE.moonCore, opacity: 0.24 + curtainOpen * 0.32 },
          ]}
        />
      }
      plane2Volumetric={
        <>
          <DoorwayLightWedge gapWidth={44} intensity={0.82} tSec={tSec} />
          <VolumetricCone
            id="s04-window-moon"
            originX={ROOM_GEO.window.x + 110}
            originY={ROOM_GEO.window.y + 30}
            targetX={ROOM_GEO.window.x - 360}
            targetY={ROOM_GEO.FLOOR_Y + 95}
            baseSpread={130 + curtainOpen * 195}
            temperature="moon"
            intensity={0.42 + curtainOpen * 0.55}
            tSec={tSec}
          />
          <DustMotes
            seed={404}
            tSec={tSec}
            impactTimes={impactTimes}
            beams={[
              ...(lampOn ? [{ originX: ROOM_GEO.lamp.baseX, originY: ROOM_GEO.lamp.shadeBotY, targetX: ROOM_GEO.lamp.baseX + 65, targetY: ROOM_GEO.FLOOR_Y + 40, innerHalfWidth: 210, color: PALETTE.tungstenCore }] : []),
              { originX: ROOM_GEO.window.x + 110, originY: ROOM_GEO.window.y + 30, targetX: ROOM_GEO.window.x - 360, targetY: ROOM_GEO.FLOOR_Y + 50, innerHalfWidth: 165, color: PALETTE.moonSilverRim },
            ]}
          />
        </>
      }
      plane3Midground={
        <>
          <BedroomMidProps
            tSec={tSec}
            doorGapPx={44}
            lampOn={lampOn}
            lampIntensity={lampWarmup}
            moonIntensity={0.65 + curtainOpen * 0.35}
            showEasterEggFingers={easterEggPeek}
          />
          <BedsideLampFixture
            isOn={lampOn}
            intensity={lampWarmup}
            chainSwingDeg={chainSwing}
            tSec={tSec}
            id="s04-lamp"
          />
          <OrganicActor
            id="s04-survivor"
            pose={pose}
            scale={S04_POSES.actorScale}
            lightLevel={lampOn ? 0.82 : 0.42}
            warmth={lampOn ? 0.78 : 0.15}
            rimSide={-1}
            lampX={ROOM_GEO.lamp.baseX}
            floorY={ROOM_GEO.FLOOR_Y}
            propGrabPoint={SCENE_BOUNDS.props.lampChain.grabPoint}
            showFloorShadow={false}
            tSec={tSec}
          />
        </>
      }
      plane4Foreground={<FogLayer layer="front" tSec={tSec} opacity={0.07} />}
    />
  );
};
