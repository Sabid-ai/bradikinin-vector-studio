/**
 * S09 Rule 4 Detail (Act 3): Tight macro study of the bedside tungsten lamp inside the shut room.
 * Plants clue_lamp_chain: brass pull-chain sways gently on its own inside the closed bedroom
 * as slow ceiling fan slices drift across the warm background wall.
 */
import React from 'react';
import { CANVAS, PALETTE } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { CeilingFanSlices, VolumetricCone } from '../atmosphere/VolumetricLamp';
import { dampedSpring, smoothstep } from '../rigs/interpolation';
import type { SceneRenderProps } from './SceneTypes';

export const Scene09_Rule4_LampChain: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const impactTimes = sfxEvents.filter((s) => s.impact_physics).map((s) => s.local_sec);

  // Brass chain begins swaying mysteriously on its own from t=5.5s onward (with gentle clink impulse at t=10.2s)
  const swayAmp = 2.0 + smoothstep(5.0, 10.0, tSec) * 10.5;
  const chainDeg =
    Math.sin(tSec * 1.9) * swayAmp +
    dampedSpring(tSec, impactTimes[0] ?? 10.2, 8.5, 1.4, 0.42);
  const chainRad = (chainDeg * Math.PI) / 180;

  const lampCx = 940;
  const shadeTopY = 235;
  const shadeBotY = 475;
  const chainLen = 195;
  const chainTopX = lampCx + 48;
  const chainTopY = shadeBotY - 6;
  const chainEndX = chainTopX + Math.sin(chainRad) * chainLen;
  const chainEndY = chainTopY + Math.cos(chainRad) * chainLen;
  const breath = 1 + 0.025 * Math.sin(tSec * 2.4);

  return (
    <CameraRig
      move="slow_push"
      tSec={tSec}
      durationSec={durationSec}
      joltX={phys.joltX}
      joltY={phys.joltY}
      plane1Back={
        <g>
          <rect x={-120} y={0} width={CANVAS.WIDTH + 240} height={CANVAS.HEIGHT} fill={PALETTE.moonDeep} />
          {/* Background wainscoting & dark bedroom wall seen behind bedside table */}
          <rect x={-120} y={760} width={CANVAS.WIDTH + 240} height={360} fill="#0c121b" />
          <line x1={-120} y1={760} x2={CANVAS.WIDTH + 240} y2={760} stroke={PALETTE.woodEdge} strokeWidth={3} opacity={0.45} />
          {/* Subtle moving ceiling fan blades slicing background wall */}
          <CeilingFanSlices cx={1540} cy={140} tSec={tSec} revPerSec={0.22} showWallSlices />
          {/* Warm halo thrown on wall behind fabric lampshade */}
          <ellipse cx={lampCx} cy={380} rx={420} ry={290} fill={PALETTE.tungstenWarm} opacity={0.18 * breath} style={{ mixBlendMode: 'screen' }} />
          <FogLayer layer="back" tSec={tSec} tint={PALETTE.tungstenWarm} opacity={0.07} />
        </g>
      }
      plane2Volumetric={
        <>
          <VolumetricCone
            id="s09-macro-tungsten"
            originX={lampCx}
            originY={shadeBotY - 22}
            targetX={lampCx + 15}
            targetY={1080}
            baseSpread={390}
            temperature="tungsten"
            intensity={1.0}
            tSec={tSec}
            filamentBreath
          />
          <DustMotes
            seed={909}
            tSec={tSec}
            impactTimes={impactTimes}
            count={42}
            beams={[
              { originX: lampCx, originY: shadeBotY - 20, targetX: lampCx + 15, targetY: 1020, innerHalfWidth: 280, color: PALETTE.tungstenCore },
            ]}
          />
        </>
      }
      plane3Midground={
        <g>
          {/* Nightstand surface below */}
          <rect x={440} y={845} width={1040} height={240} fill={PALETTE.woodDark} />
          <line x1={440} y1={845} x2={1480} y2={845} stroke={PALETTE.tungstenRim} strokeWidth={2.2} opacity={0.78} />

          {/* Ceramic lamp stem & base */}
          <path
            d={`M ${lampCx - 74} 845 L ${lampCx + 74} 845 L ${lampCx + 42} 798 L ${lampCx + 24} ${shadeBotY} L ${lampCx - 24} ${shadeBotY} L ${lampCx - 42} 798 Z`}
            fill={PALETTE.woodDark}
            stroke={PALETTE.tungstenWarm}
            strokeWidth={1.8}
          />

          {/* Glowing incandescent bulb & delicate tungsten filament visible underneath shade */}
          <ellipse cx={lampCx} cy={shadeBotY - 10} rx={36} ry={46} fill={PALETTE.tungstenCore} opacity={0.88 * breath} />
          <path
            d={`M ${lampCx - 11} ${shadeBotY - 26} Q ${lampCx} ${shadeBotY - 6} ${lampCx + 11} ${shadeBotY - 26}`}
            fill="none"
            stroke="#fff7e6"
            strokeWidth={2.6}
          />

          {/* Swaying beaded brass pull-chain (Hero clue_lamp_chain!) */}
          <g>
            {Array.from({ length: 16 }, (_, idx) => {
              const frac = (idx + 1) / 16;
              const bx = chainTopX + (chainEndX - chainTopX) * frac;
              const by = chainTopY + (chainEndY - chainTopY) * frac;
              return <circle key={idx} cx={bx.toFixed(1)} cy={by.toFixed(1)} r={3.4} fill={PALETTE.tungstenCore} />;
            })}
            {/* Brass acorn pull weight at tip */}
            <ellipse
              cx={chainEndX}
              cy={chainEndY + 12}
              rx={8}
              ry={13}
              fill={PALETTE.tungstenMid}
              stroke={PALETTE.tungstenCore}
              strokeWidth={1.5}
              transform={`rotate(${(-chainDeg).toFixed(1)}, ${chainEndX}, ${chainEndY + 12})`}
            />
          </g>

          {/* Large close-up fabric lampshade */}
          <polygon
            points={`${lampCx - 140},${shadeTopY} ${lampCx + 140},${shadeTopY} ${lampCx + 275},${shadeBotY} ${lampCx - 275},${shadeBotY}`}
            fill="#3a2f22"
            stroke={PALETTE.tungstenRim}
            strokeWidth={2.2}
          />
          <polygon
            points={`${lampCx - 128},${shadeTopY + 10} ${lampCx + 128},${shadeTopY + 10} ${lampCx + 258},${shadeBotY - 6} ${lampCx - 258},${shadeBotY - 6}`}
            fill={PALETTE.tungstenCore}
            opacity={0.36 * breath}
          />
          {/* Subtle rim along pillow silhouette on right */}
          <path d="M 1490 795 Q 1680 715 1910 770 L 1910 1080 L 1490 1080 Z" fill={PALETTE.woodMid} />
          <path d="M 1490 795 Q 1680 715 1910 770" fill="none" stroke={PALETTE.tungstenRim} strokeWidth={2.0} opacity={0.55} />
        </g>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="lampshade_edge_left" />
          <FogLayer layer="front" tSec={tSec} tint={PALETTE.tungstenWarm} opacity={0.05} />
        </>
      }
    />
  );
};
