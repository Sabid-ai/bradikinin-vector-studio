/**
 * S03 Rule 1 Detail (Act 2): Low-angle floor macro right down glistening 2.5D oak planks
 * cut cleanly in two by the silver doorway moonlight wedge.
 */
import React from 'react';
import { CANVAS, PALETTE } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { VolumetricCone } from '../atmosphere/VolumetricLamp';
import type { SceneRenderProps } from './SceneTypes';

export const Scene03_Rule1_FloorStrip: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const floorY = 610; // Low-angle macro horizon puts floor dominant across lower half
  const breath = 1 + 0.03 * Math.sin(tSec * 0.9);
  const impactTimes = sfxEvents.filter((s) => s.impact_physics).map((s) => s.local_sec);

  return (
    <CameraRig
      move="lateral_dolly"
      tSec={tSec}
      durationSec={durationSec}
      joltX={phys.joltX}
      joltY={phys.joltY}
      plane1Back={
        <g>
          <rect x={-120} y={0} width={CANVAS.WIDTH + 240} height={floorY + 6} fill={PALETTE.moonDeep} />
          {/* Lower wainscoting & baseboard seen from floor level */}
          <rect x={-120} y={240} width={CANVAS.WIDTH + 240} height={floorY - 240 + 4} fill="#0e1620" />
          <rect x={-120} y={floorY - 46} width={CANVAS.WIDTH + 240} height={50} fill={PALETTE.woodDark} />
          {/* Cracked door bottom left emitting blazing silver beam */}
          <rect x={165} y={110} width={250} height={floorY - 106} fill={PALETTE.woodMid} stroke={PALETTE.woodEdge} strokeWidth={2} />
          <rect x={415} y={110} width={52} height={floorY - 106} fill={PALETTE.moonCore} opacity={0.62 * breath} />
          <line x1={415} y1={110} x2={415} y2={floorY} stroke={PALETTE.moonSilverRim} strokeWidth={2.4} opacity={0.9} />
          {/* Tall bed leg & dark under-bed cavity visible on right */}
          <rect x={1230} y={230} width={560} height={240} fill={PALETTE.woodDark} />
          <rect x={1230} y={466} width={38} height={floorY - 462} fill={PALETTE.woodMid} />
          <rect x={1268} y={468} width={520} height={floorY - 464} fill={PALETTE.anomalyPitch} />
          <line x1={1230} y1={230} x2={1230} y2={floorY} stroke={PALETTE.moonSilverRim} strokeWidth={2} opacity={0.55} />

          {/* Sweeping exterior tree shadow drifting slowly across upper wall */}
          <path
            d={`M 680 ${180 + Math.sin(tSec * 0.7) * 14} Q 960 ${240 + Math.sin(tSec * 0.7) * 18} 1240 ${210 + Math.sin(tSec * 0.7) * 10}`}
            fill="none"
            stroke={PALETTE.nightVoid}
            strokeWidth={28}
            opacity={0.35}
          />

          <PerspectiveFloor
            floorY={floorY}
            vanishX={720}
            vanishY={290}
            specularPools={[
              { x: 640, width: 320, color: PALETTE.moonSilverRim, opacity: 0.56 },
              { x: 960, width: 220, color: PALETTE.moonCore, opacity: 0.34 },
            ]}
            underBedDarkStrip={{ x: 1245, w: 540, opacity: 0.96 }}
          />
          <FogLayer layer="back" tSec={tSec} opacity={0.11} />
        </g>
      }
      plane2Volumetric={
        <>
          {/* Dramatic silver floor blade slicing room in two */}
          <VolumetricCone
            id="s03-door-blade"
            originX={440}
            originY={210}
            targetX={860}
            targetY={1040}
            baseSpread={290}
            temperature="moon"
            intensity={1.0}
            tSec={tSec}
          />
          <polygon
            points={`415,${floorY - 2} 468,${floorY - 2} 1180,1030 590,1030`}
            fill={PALETTE.moonSilverRim}
            opacity={0.28 * breath}
            style={{ mixBlendMode: 'screen' }}
          />
          <DustMotes
            seed={303}
            tSec={tSec}
            impactTimes={impactTimes}
            beams={[
              { originX: 440, originY: 180, targetX: 860, targetY: 960, innerHalfWidth: 200, color: PALETTE.moonSilverRim },
            ]}
          />
        </>
      }
      plane3Midground={
        <g>
          {/* Specular dust & crisp edge showing left/right floor split */}
          <line x1={465} y1={floorY} x2={1145} y2={980} stroke={PALETTE.moonSilverRim} strokeWidth={1.6} opacity={0.45} />
          <line x1={415} y1={floorY} x2={615} y2={980} stroke={PALETTE.moonSilverRim} strokeWidth={1.6} opacity={0.45} />
        </g>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="doorframe_left" />
          <FogLayer layer="front" tSec={tSec} opacity={0.09} />
        </>
      }
    />
  );
};
