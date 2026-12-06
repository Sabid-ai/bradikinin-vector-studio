/**
 * S11 Mid-Point Turn — Quiet Narrator Slip (Act 4 Spike: tension 0.95):
 * Split audio S11a + 1.80s EXACT dead-air silence + S11b.
 * Sister steps 3 paces out of her bedroom into the hallway; right on dead-air start,
 * overhead bulb suffers sharp electrical dip (0.55 opacity), camera abruptly freezes,
 * floor shadow disobeys the lamp angle, and faint crimson dread undertone (0.20) hits!
 */
import React from 'react';
import { CANVAS, PALETTE, ROOM_GEO, SCENE_BOUNDS } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { VolumetricCone } from '../atmosphere/VolumetricLamp';
import { dampedSpring, sampleLaggedPose } from '../rigs/interpolation';
import { OrganicActor } from '../rigs/OrganicRig';
import { S11_POSES } from './scenePoses';
import type { SceneRenderProps } from './SceneTypes';

export const Scene11_MidTurn_Slip: React.FC<SceneRenderProps> = ({
  tSec,
  durationSec,
  sfxEvents,
  deadAirLocal = [12.37, 14.17],
}) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const [daStart, daEnd] = deadAirLocal;
  const inDeadAir = tSec >= daStart && tSec <= daEnd;

  // Overhead bulb sharp electrical dip strictly locked to dead-air silence window (0.55 opacity!)
  let electricalDip = 1.0;
  if (tSec >= daStart - 0.35 && tSec < daStart) {
    // Brief pre-dip stutter synced to s11_bulb_dip SFX
    electricalDip = 0.72 + 0.25 * Math.sin((tSec - daStart) * 58);
  } else if (inDeadAir) {
    electricalDip = 0.55;
  } else if (tSec > daEnd && tSec < daEnd + 0.5) {
    electricalDip = 0.55 + ((tSec - daEnd) / 0.5) * 0.4;
  }

  const pose = sampleLaggedPose(S11_POSES.poses, tSec);
  const bulbSwing = inDeadAir ? 0 : dampedSpring(tSec, daStart - 0.35, 6.2, 0.85, 0.65);
  const impactTimes = sfxEvents.filter((s) => s.impact_physics).map((s) => s.local_sec);

  return (
    <CameraRig
      move="peak_freeze"
      tSec={tSec}
      durationSec={durationSec}
      freezeWindow={deadAirLocal}
      joltX={inDeadAir ? 0 : phys.joltX}
      joltY={inDeadAir ? 0 : phys.joltY}
      crimsonWashOpacity={inDeadAir ? 0.20 : tSec > daEnd ? 0.08 : 0.04}
      plane1Back={
        <g id="hallway-cutaway-back">
          <rect x={-120} y={0} width={CANVAS.WIDTH + 240} height={ROOM_GEO.FLOOR_Y + 6} fill={PALETTE.moonDeep} />
          {/* Long receding upper hallway wainscoting */}
          <rect x={-120} y={ROOM_GEO.WAINSCOT_Y} width={CANVAS.WIDTH + 240} height={ROOM_GEO.FLOOR_Y - ROOM_GEO.WAINSCOT_Y + 4} fill="#0b1118" />
          <line x1={-120} y1={ROOM_GEO.WAINSCOT_Y} x2={CANVAS.WIDTH + 240} y2={ROOM_GEO.WAINSCOT_Y} stroke={PALETTE.woodEdge} strokeWidth={4} />

          {/* Recessed hallway arch leading toward dark downstairs stairs on right */}
          <path
            d={`M 1180 ${ROOM_GEO.FLOOR_Y} L 1180 310 Q 1370 215 1560 310 L 1560 ${ROOM_GEO.FLOOR_Y} Z`}
            fill={PALETTE.nightVoid}
            stroke={PALETTE.woodMid}
            strokeWidth={8}
          />

          {/* Bedroom doorway left that sister stepped out of */}
          <rect x={165} y={248} width={165} height={ROOM_GEO.FLOOR_Y - 246} fill="#141e2a" stroke={PALETTE.woodMid} strokeWidth={10} />
          <line x1={330} y1={248} x2={330} y2={ROOM_GEO.FLOOR_Y} stroke={PALETTE.tungstenRim} strokeWidth={1.8} opacity={0.5} />

          {/* Wall light switch plate at exact SCENE_BOUNDS.props.hallSwitch.grabPoint {640, 540} */}
          <rect x={630} y={518} width={22} height={44} rx={2} fill={PALETTE.woodMid} stroke={PALETTE.tungstenWarm} strokeWidth={1.3} />
          <rect x={638} y={534} width={6} height={12} fill={PALETTE.tungstenCore} />

          <PerspectiveFloor
            floorY={ROOM_GEO.FLOOR_Y}
            vanishX={1370}
            vanishY={450}
            specularPools={[
              { x: 780, width: 420, color: PALETTE.tungstenCore, opacity: 0.42 * electricalDip },
              { x: 250, width: 180, color: PALETTE.moonCore, opacity: 0.25 },
            ]}
          />
          <FogLayer layer="back" tSec={tSec} opacity={0.10} />
        </g>
      }
      plane2Volumetric={
        <>
          {/* Hanging overhead hallway tungsten bulb dipping sharply on dead air */}
          <g transform={`rotate(${bulbSwing.toFixed(2)}, 780, 110)`}>
            <line x1={780} y1={110} x2={780} y2={252} stroke={PALETTE.woodEdge} strokeWidth={2.5} />
            <ellipse cx={780} cy={260} rx={12} ry={16} fill={PALETTE.tungstenCore} opacity={0.9 * electricalDip} />
            <VolumetricCone
              id="s11-hall-cone"
              originX={780}
              originY={260}
              targetX={780}
              targetY={ROOM_GEO.FLOOR_Y + 95}
              baseSpread={310}
              temperature="tungsten"
              intensity={0.95}
              electricalDip={electricalDip}
              tSec={tSec}
              filamentBreath
            />
          </g>
          <DustMotes
            seed={1111}
            tSec={tSec}
            impactTimes={impactTimes}
            beams={[
              { originX: 780, originY: 260, targetX: 780, targetY: ROOM_GEO.FLOOR_Y + 40, innerHalfWidth: 230, color: PALETTE.tungstenCore },
            ]}
          />
        </>
      }
      plane3Midground={
        <g>
          {/* Sister taking 3 steps past her doorframe -> freezes dead still on dead-air dip with disobedient shadow! */}
          <OrganicActor
            id="s11-sister"
            pose={pose}
            scale={S11_POSES.actorScale}
            lightLevel={0.78 * electricalDip}
            warmth={0.82}
            rimSide={1}
            lampX={780}
            floorY={ROOM_GEO.FLOOR_Y}
            propGrabPoint={SCENE_BOUNDS.props.hallSwitch.grabPoint}
            showFloorShadow
            disobeyShadow={inDeadAir}
            showEyeGlint={inDeadAir}
            tSec={inDeadAir ? daStart : tSec}
          />
          {/* Faint looming silhouette inside hallway arch strictly during 1.8s dead-air dip */}
          {inDeadAir && (
            <g opacity={0.85}>
              <path
                d={`M 1295 ${ROOM_GEO.FLOOR_Y} C 1310 610 1322 465 1345 412 Q 1372 375 1396 415 C 1418 470 1425 615 1445 ${ROOM_GEO.FLOOR_Y} Z`}
                fill={PALETTE.anomalyPitch}
              />
              <ellipse cx={1362} cy={422} rx={2.2} ry={1.2} fill={PALETTE.crimsonCaption} opacity={0.72} />
              <ellipse cx={1380} cy={422} rx={2.2} ry={1.2} fill={PALETTE.crimsonCaption} opacity={0.72} />
            </g>
          )}
        </g>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="doorframe_right" />
          <FogLayer layer="front" tSec={tSec} opacity={0.07} />
        </>
      }
    />
  );
};
