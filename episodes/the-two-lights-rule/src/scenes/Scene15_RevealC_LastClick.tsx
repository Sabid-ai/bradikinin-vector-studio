/**
 * S15 Reveal Scene C — The Lingering Gut-Punch (Act 5 Climax, ~20.2s):
 * Tight close-up of the dying warm bedside filament and frozen survivor.
 * Right at s15_filament_click (~0.35s before the final 3.5s dead-air silence),
 * the warm filament pops completely dark; cold moonlight throws ONE clean unbroken shadow
 * surging straight up from beneath the bed across the pillow — followed by a 3.5s dead-air fade to pitch black.
 */
import React from 'react';
import { CANVAS, PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { VolumetricCone } from '../atmosphere/VolumetricLamp';
import { smoothstep } from '../rigs/interpolation';
import { AnomalyShadowRig } from '../rigs/OrganicRig';
import type { SceneRenderProps } from './SceneTypes';

export const Scene15_RevealC_LastClick: React.FC<SceneRenderProps> = ({
  tSec,
  durationSec,
  sfxEvents,
  deadAirLocal = [16.67, 20.17],
}) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const [daStart, daEnd] = deadAirLocal;
  const clickSec = Math.max(12.0, daStart - 0.35);
  const bulbDead = tSec >= clickSec;

  // Flickering tungsten glow dies abruptly on tiny metallic filament click
  const preFlicker =
    !bulbDead
      ? Math.max(0.32, 0.88 - smoothstep(3.0, clickSec, tSec) * 0.42 + 0.14 * Math.sin(tSec * 37) * Math.sin(tSec * 9.1))
      : 0;

  // Brief glowing red-orange dying ember right after filament pops (0.45s decay)
  const emberOp = bulbDead ? Math.max(0, 1 - (tSec - clickSec) / 0.55) : 0;

  // Unbroken moonlight shadow surges straight across the pillow once warm bulb goes dark
  const surge = bulbDead
    ? 0.45 + smoothstep(clickSec, clickSec + 1.1, tSec) * 0.55
    : 0.22 + smoothstep(2.0, clickSec, tSec) * 0.23;

  // Final 3.5s dead-air slow fade of single moonlit cone into pitch black
  const finalFadeOut = tSec >= daStart ? smoothstep(daStart + 0.6, daEnd - 0.25, tSec) : 0;
  const moonIntensity = Math.max(0.0, (1.0 - finalFadeOut) * (bulbDead ? 1.05 : 0.78));

  const lampX = 520;
  const shadeBotY = 475;

  return (
    <g>
      <CameraRig
        move="peak_freeze"
        tSec={tSec}
        durationSec={durationSec}
        freezeWindow={deadAirLocal}
        joltX={tSec >= daStart ? 0 : phys.joltX}
        joltY={tSec >= daStart ? 0 : phys.joltY}
        crimsonWashOpacity={bulbDead ? 0.22 * (1 - finalFadeOut) : 0.10}
        plane1Back={
          <g>
            <rect x={-120} y={0} width={CANVAS.WIDTH + 240} height={CANVAS.HEIGHT} fill={PALETTE.nightVoid} />
            {/* Bedroom wall behind headboard & lamp */}
            <rect x={-120} y={90} width={CANVAS.WIDTH + 240} height={810} fill={PALETTE.moonDeep} opacity={1 - finalFadeOut * 0.92} />
            {/* Open moonlit window glow spilling cleanly from right */}
            <rect x={1610} y={140} width={280} height={490} fill="#182b42" opacity={moonIntensity * 0.85} />
            <line x1={1750} y1={140} x2={1750} y2={630} stroke={PALETTE.nightVoid} strokeWidth={10} />
            <line x1={1610} y1={385} x2={1890} y2={385} stroke={PALETTE.nightVoid} strokeWidth={10} />
            <FogLayer layer="back" tSec={tSec} opacity={0.09 * (1 - finalFadeOut)} />
          </g>
        }
        plane2Volumetric={
          <>
            {/* Dying warm bedside tungsten cone */}
            {!bulbDead && (
              <VolumetricCone
                id="s15-dying-tungsten"
                originX={lampX}
                originY={shadeBotY - 12}
                targetX={lampX + 120}
                targetY={1060}
                baseSpread={340}
                temperature="tungsten"
                intensity={preFlicker}
                tSec={tSec}
                filamentBreath
              />
            )}
            {/* Unopposed cold moonlight pouring diagonally across bed & pillow */}
            <VolumetricCone
              id="s15-lone-moon"
              originX={1730}
              originY={185}
              targetX={960}
              targetY={1060}
              baseSpread={430}
              temperature="moon"
              intensity={moonIntensity}
              tSec={tSec}
            />
            <DustMotes
              seed={1515}
              tSec={tSec}
              count={36}
              beams={[
                { originX: 1730, originY: 185, targetX: 960, targetY: 1020, innerHalfWidth: 270, color: PALETTE.moonSilverRim },
              ]}
            />
          </>
        }
        plane3Midground={
          <g opacity={1 - finalFadeOut * 0.9}>
            {/* Bedside lamp close-up on left */}
            <rect x={390} y={810} width={260} height={270} fill={PALETTE.woodDark} />
            <path d={`M ${lampX - 46} 810 L ${lampX + 46} 810 L ${lampX + 18} ${shadeBotY} L ${lampX - 18} ${shadeBotY} Z`} fill={PALETTE.woodDark} />
            {/* Exposed glass bulb + filament */}
            <ellipse
              cx={lampX}
              cy={shadeBotY - 4}
              rx={28}
              ry={36}
              fill={bulbDead ? '#221b18' : PALETTE.tungstenCore}
              opacity={bulbDead ? 0.85 : 0.9 * preFlicker}
              stroke={PALETTE.moonSlate}
              strokeWidth={1.4}
            />
            {/* Hot filament wire — snaps into tiny dying orange ember at clickSec! */}
            {!bulbDead ? (
              <path
                d={`M ${lampX - 10} ${shadeBotY - 18} Q ${lampX} ${shadeBotY + 2} ${lampX + 10} ${shadeBotY - 18}`}
                fill="none"
                stroke="#fff7e6"
                strokeWidth={2.4}
                opacity={preFlicker}
              />
            ) : emberOp > 0.02 ? (
              <>
                <line x1={lampX - 10} y1={shadeBotY - 16} x2={lampX - 2} y2={shadeBotY - 4} stroke="#f97316" strokeWidth={2.2} opacity={emberOp} />
                <line x1={lampX + 10} y1={shadeBotY - 16} x2={lampX + 5} y2={shadeBotY - 6} stroke="#ef4444" strokeWidth={2.2} opacity={emberOp} />
                <circle cx={lampX} cy={shadeBotY - 6} r={18 * emberOp} fill={PALETTE.tungstenCore} opacity={emberOp * 0.55} />
              </>
            ) : null}
            {/* Lampshade silhouette */}
            <polygon
              points={`${lampX - 110},290 ${lampX + 110},290 ${lampX + 210},${shadeBotY} ${lampX - 210},${shadeBotY}`}
              fill={bulbDead ? PALETTE.woodDark : '#382d20'}
              stroke={bulbDead ? PALETTE.moonSlate : PALETTE.tungstenRim}
              strokeWidth={2}
            />

            {/* Mattress, pillow & wide-eyed silhouette frozen on bed */}
            <rect x={760} y={715} width={860} height={365} rx={16} fill="#161f2b" />
            <path d="M 790 718 Q 920 655 1060 715 Z" fill="#233042" />
            <line x1={790} y1={716} x2={1580} y2={716} stroke={PALETTE.moonSilverRim} strokeWidth={1.8} opacity={0.55 * moonIntensity} />

            {/* Frozen silhouette head on pillow staring straight upward */}
            <g transform="translate(925, 678)">
              <path
                d="M -36 32 C -46 6 -40 -36 4 -42 C 42 -46 52 -10 48 16 L 56 26 L 38 36 Z"
                fill={bulbDead ? PALETTE.actorShadow : PALETTE.actorMid}
                stroke={PALETTE.moonSilverRim}
                strokeWidth={1.8}
                opacity={0.92}
              />
              {/* Wide-open eye glint — do not close your eyes! */}
              <ellipse cx={16} cy={-8} rx={4.2} ry={2.4} fill={PALETTE.actorLitCool} opacity={0.9 * (1 - finalFadeOut)} />
            </g>

            {/* Unbroken moonlight shadow surging straight up from beneath bed across the pillow! */}
            <AnomalyShadowRig
              id="s15-climax"
              baseX={1245}
              baseY={ROOM_GEO.FLOOR_Y + 95}
              riseProgress={surge}
              fingerSpread={1.25}
              showEyes={bulbDead}
              tSec={tSec >= daStart ? daStart : tSec}
            />
          </g>
        }
        plane4Foreground={
          <>
            <ForegroundFrameProp kind="lampshade_rim_left" />
            <FogLayer layer="front" tSec={tSec} opacity={0.07 * (1 - finalFadeOut)} />
          </>
        }
      />

      {/* Final velvety fade-to-pitch-black strictly over final 3.5s dead air */}
      {finalFadeOut > 0.005 && (
        <rect
          x={0}
          y={0}
          width={CANVAS.WIDTH}
          height={CANVAS.HEIGHT}
          fill={PALETTE.nightVoid}
          opacity={finalFadeOut}
        />
      )}
    </g>
  );
};
