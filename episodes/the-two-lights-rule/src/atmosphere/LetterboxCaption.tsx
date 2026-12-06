/**
 * LetterboxCaption.tsx — Bundled @remotion/google-fonts/Inter (weight 300),
 * 16:9 dark letterbox bars, 128x128 tiled organic film grain (numOctaves="1", slope="0.03"),
 * and clean fade-in/out subtitles (ZERO CRT/VHS/HUD overlays).
 */
import React from 'react';
import { loadFont } from '@remotion/google-fonts/Inter';
import { CANVAS, PALETTE } from '../HOUSE_BIBLE';
import { easeOutCubic } from '../rigs/interpolation';

const { fontFamily } = loadFont('normal', {
  weights: ['300'],
  subsets: ['latin'],
});

export interface CaptionCue {
  local_start_sec: number;
  local_end_sec: number;
  start_frame: number;
  end_frame: number;
  text: string;
  lines: string[];
  is_peak?: boolean;
}

export const LetterboxOverlay: React.FC<{
  frame: number;
  activeCaption: CaptionCue | null;
  sceneTimeSec: number;
  sceneFadeOpacity?: number; // 0 = full image, 1 = dark breath black
}> = ({ frame, activeCaption, sceneTimeSec, sceneFadeOpacity = 0 }) => {
  // Compute 0.28s easeOutCubic fade in & out for current caption
  let capOp = 0;
  if (activeCaption) {
    const fadeDur = 0.28;
    const tIn = (sceneTimeSec - activeCaption.local_start_sec) / fadeDur;
    const tOut = (activeCaption.local_end_sec - sceneTimeSec) / fadeDur;
    capOp = Math.min(easeOutCubic(tIn), easeOutCubic(tOut));
  }

  // Deterministic subtle grain seed shift every 2 frames (128x128 fast tile, numOctaves=1)
  const grainSeed = (Math.floor(frame / 2) % 37) + 1;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
      }}
    >
      {/* 128x128 tiled organic grain + subtle edge vignette (strictly ZERO CRT/VHS effects) */}
      <svg
        width={CANVAS.WIDTH}
        height={CANVAS.HEIGHT}
        viewBox={`0 0 ${CANVAS.WIDTH} ${CANVAS.HEIGHT}`}
        style={{ position: 'absolute', inset: 0 }}
      >
        <defs>
          <filter id="organic-grain-tile" x="0" y="0" width="128" height="128" filterUnits="userSpaceOnUse">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves={1}
              seed={grainSeed}
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope={0.03} />
            </feComponentTransfer>
          </filter>
          <pattern id="grain-pat" width="128" height="128" patternUnits="userSpaceOnUse">
            <rect width="128" height="128" filter="url(#organic-grain-tile)" />
          </pattern>
          <radialGradient id="cinema-vignette" cx="50%" cy="48%" r="64%">
            <stop offset="56%" stopColor={PALETTE.nightVoid} stopOpacity="0" />
            <stop offset="100%" stopColor={PALETTE.nightVoid} stopOpacity="0.62" />
          </radialGradient>
        </defs>

        <rect x={0} y={0} width={CANVAS.WIDTH} height={CANVAS.HEIGHT} fill="url(#cinema-vignette)" />
        <rect x={0} y={0} width={CANVAS.WIDTH} height={CANVAS.HEIGHT} fill="url(#grain-pat)" />

        {/* Crisp 16:9 Cinema Letterbox Bars */}
        <rect x={0} y={0} width={CANVAS.WIDTH} height={CANVAS.LETTERBOX_TOP} fill={PALETTE.nightVoid} />
        <rect
          x={0}
          y={CANVAS.HEIGHT - CANVAS.LETTERBOX_BOTTOM}
          width={CANVAS.WIDTH}
          height={CANVAS.LETTERBOX_BOTTOM}
          fill={PALETTE.nightVoid}
        />

        {/* Smooth 10-15 frame dark-breath scene transition veil (strictly underneath captions) */}
        {sceneFadeOpacity > 0.004 && (
          <rect
            x={0}
            y={CANVAS.LETTERBOX_TOP}
            width={CANVAS.WIDTH}
            height={CANVAS.HEIGHT - CANVAS.LETTERBOX_TOP - CANVAS.LETTERBOX_BOTTOM}
            fill={PALETTE.nightVoid}
            opacity={sceneFadeOpacity}
          />
        )}
      </svg>

      {/* Bundled Inter Light (300) Captions — centered in bottom cinema bar */}
      {activeCaption && capOp > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            bottom: 14,
            height: CANVAS.LETTERBOX_BOTTOM - 22,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            fontFamily,
            fontWeight: 300,
            fontSize: 37.5,
            lineHeight: 1.24,
            letterSpacing: '3.5px',
            color: activeCaption.is_peak ? PALETTE.crimsonCaption : PALETTE.captionText,
            textShadow: `0 2px 14px ${PALETTE.captionShadow}`,
            opacity: capOp,
          }}
        >
          {activeCaption.lines.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      )}
    </div>
  );
};
