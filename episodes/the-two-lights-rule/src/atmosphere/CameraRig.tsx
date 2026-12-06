/**
 * CameraRig.tsx — 4-Plane Cinema Depth Parallax (0.7x / 1.0x / 1.32x),
 * Rotated Camera Moves (lateral_dolly, vertical_drift, slow_push, peak_freeze),
 * and Audio-Reactive Impulse Micro-Shake.
 */
import React from 'react';
import { CANVAS, PALETTE } from '../HOUSE_BIBLE';
import { clamp, smoothstep } from '../rigs/interpolation';

export type CameraMoveType = 'lateral_dolly' | 'vertical_drift' | 'slow_push' | 'peak_freeze';

export interface CameraRigProps {
  move: CameraMoveType;
  tSec: number;
  durationSec: number;
  freezeWindow?: [number, number]; // abrupt peak-beat freeze window
  joltX?: number;
  joltY?: number;
  plane1Back: React.ReactNode; // 0.7x parallax
  plane2Volumetric: React.ReactNode; // 1.0x parallax
  plane3Midground: React.ReactNode; // 1.0x parallax
  plane4Foreground?: React.ReactNode; // 1.32x parallax (blurred velvety pitch-black edges)
  crimsonWashOpacity?: number; // strictly <= 0.26 on peak dread / reveals
}

export const CameraRig: React.FC<CameraRigProps> = ({
  move,
  tSec,
  durationSec,
  freezeWindow,
  joltX = 0,
  joltY = 0,
  plane1Back,
  plane2Volumetric,
  plane3Midground,
  plane4Foreground,
  crimsonWashOpacity = 0,
}) => {
  // Compute effective camera time (halts dead still during abrupt peak-beat freeze!)
  let camT = tSec;
  if (freezeWindow) {
    const [f0, f1] = freezeWindow;
    if (tSec >= f0 && tSec <= f1) {
      camT = f0;
    } else if (tSec > f1) {
      camT = f0 + (tSec - f1);
    }
  }

  const p = clamp(camT / Math.max(0.1, durationSec), 0, 1);
  let panX = 0;
  let panY = 0;
  let zoom = 1.0;

  if (move === 'lateral_dolly') {
    panX = -26 + p * 52;
    zoom = 1.015 + p * 0.015;
  } else if (move === 'vertical_drift') {
    panY = 22 - p * 44;
    panX = -10 + p * 20;
    zoom = 1.02 + p * 0.015;
  } else if (move === 'slow_push') {
    zoom = 1.0 + smoothstep(0, 1, p) * 0.058;
    panX = -12 + p * 24;
  } else if (move === 'peak_freeze') {
    zoom = 1.0 + smoothstep(0, 0.75, p) * 0.052;
    panX = -14 + p * 22;
  }

  const cx = CANVAS.WIDTH / 2;
  const cy = CANVAS.HEIGHT / 2;

  const transformForParallax = (mult: number) => {
    const tx = panX * mult + joltX * mult;
    const ty = panY * mult + joltY * mult;
    const sc = 1 + (zoom - 1) * (0.7 + 0.3 * mult);
    return `translate(${(cx + tx).toFixed(2)}, ${(cy + ty).toFixed(2)}) scale(${sc.toFixed(4)}) translate(${(-cx).toFixed(2)}, ${(-cy).toFixed(2)})`;
  };

  const safeCrimson = Math.max(0, Math.min(0.24, crimsonWashOpacity));

  return (
    <g id="camera-rig">
      {/* Plane 1 — Deep Background (0.7x parallax) */}
      <g id="plane-1-back" transform={transformForParallax(0.7)}>
        {plane1Back}
      </g>

      {/* Plane 2 — Feathered Volumetric Lighting Rig (1.0x) */}
      <g id="plane-2-volumetric" transform={transformForParallax(1.0)}>
        {plane2Volumetric}
      </g>

      {/* Plane 3 — Midground Props, Rim-Lighting & Organic Actors (1.0x) */}
      <g id="plane-3-midground" transform={transformForParallax(1.0)}>
        {plane3Midground}
      </g>

      {/* Subtle crimson dread wash strictly on peak beats (<= 0.24 opacity) */}
      {safeCrimson > 0.005 && (
        <rect
          x={0}
          y={0}
          width={CANVAS.WIDTH}
          height={CANVAS.HEIGHT}
          fill={PALETTE.crimsonWash}
          opacity={safeCrimson}
          style={{ mixBlendMode: 'multiply' }}
        />
      )}

      {/* Plane 4 — Extreme Foreground Blurred Framing (1.32x parallax) */}
      {plane4Foreground && (
        <g id="plane-4-foreground" transform={transformForParallax(1.32)}>
          {plane4Foreground}
        </g>
      )}
    </g>
  );
};

/** Reusable Plane 4 velvety pitch-black blurred foreground framing props with tight CPU-fast filter bbox */
export const ForegroundFrameProp: React.FC<{
  kind: string;
}> = ({ kind }) => {
  if (!kind || kind === 'none') return null;

  if (kind === 'bedpost_left' || kind === 'headboard_left' || kind === 'banister_post_left' || kind === 'doorframe_left') {
    return (
      <g id={`fg-${kind}`}>
        <defs>
          <filter id={`fg-blur-${kind}`} filterUnits="userSpaceOnUse" x={-40} y={0} width={240} height={CANVAS.HEIGHT}>
            <feGaussianBlur stdDeviation="5.5" />
          </filter>
        </defs>
        <g filter={`url(#fg-blur-${kind})`} fill={PALETTE.nightVoid} opacity={0.94}>
          <rect x={-30} y={40} width={118} height={CANVAS.HEIGHT} />
          {kind === 'bedpost_left' && <circle cx={58} cy={225} r={54} />}
          {kind === 'banister_post_left' && (
            <>
              <rect x={-10} y={140} width={142} height={42} rx={8} />
              <polygon points="78,340 205,460 205,525 78,405" />
            </>
          )}
        </g>
      </g>
    );
  }

  if (kind === 'curtain_edge_right' || kind === 'bedpost_right' || kind === 'doorframe_right' || kind === 'window_mullion_right') {
    return (
      <g id={`fg-${kind}`}>
        <defs>
          <filter id={`fg-blur-${kind}`} filterUnits="userSpaceOnUse" x={CANVAS.WIDTH - 240} y={0} width={280} height={CANVAS.HEIGHT}>
            <feGaussianBlur stdDeviation="5.5" />
          </filter>
        </defs>
        <g filter={`url(#fg-blur-${kind})`} fill={PALETTE.nightVoid} opacity={0.94}>
          {kind === 'curtain_edge_right' ? (
            <path d={`M ${CANVAS.WIDTH + 30} 0 L ${CANVAS.WIDTH - 115} 0 Q ${CANVAS.WIDTH - 165} 520 ${CANVAS.WIDTH - 92} ${CANVAS.HEIGHT} L ${CANVAS.WIDTH + 30} ${CANVAS.HEIGHT} Z`} />
          ) : (
            <rect x={CANVAS.WIDTH - 108} y={30} width={145} height={CANVAS.HEIGHT} />
          )}
          {kind === 'bedpost_right' && <circle cx={CANVAS.WIDTH - 66} cy={248} r={52} />}
        </g>
      </g>
    );
  }

  if (kind === 'lampshade_edge_left' || kind === 'lampshade_rim_left' || kind === 'blanket_fold_left') {
    return (
      <g id={`fg-${kind}`}>
        <defs>
          <filter id={`fg-blur-${kind}`} filterUnits="userSpaceOnUse" x={-40} y={360} width={340} height={720}>
            <feGaussianBlur stdDeviation="5.5" />
          </filter>
        </defs>
        <g filter={`url(#fg-blur-${kind})`} fill={PALETTE.nightVoid} opacity={0.92}>
          <path d="M -30 480 Q 170 520 215 1080 L -30 1080 Z" />
        </g>
      </g>
    );
  }

  if (kind === 'mattress_edge_top') {
    return (
      <g id="fg-mattress-top">
        <defs>
          <filter id="fg-blur-mattress" filterUnits="userSpaceOnUse" x={0} y={0} width={CANVAS.WIDTH} height={260}>
            <feGaussianBlur stdDeviation="5.5" />
          </filter>
        </defs>
        <rect x={-40} y={0} width={CANVAS.WIDTH + 80} height={162} fill={PALETTE.nightVoid} opacity={0.92} filter="url(#fg-blur-mattress)" />
      </g>
    );
  }

  return null;
};
